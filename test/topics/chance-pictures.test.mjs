// =============================================================
// test/topics/chance-pictures.test.mjs — Probability: questions read from a drawing or set inside another
// topic (generators/exam/chancePictures.js), and the fixes to the older questions. Every answer is worked
// out again from the drawing and the words of the question.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { DIFFS, checkStructure, gen, genStage5, keepVariantsOf } from '../_helpers.mjs';
import { EXAM_OPS as PICTURES } from '../../generators/exam/chancePictures.js';
import { EXAM_OPS as PROBABILITY } from '../../generators/exam/probability.js';
import { mulberry32 } from '../../generators/genUtils.js';

const TOPIC = 'Probability';
const plain = (s) => s.replace(/\{\{\w+:([^}]*)\}\}/g, '$1');
// "3/4", "\frac{3}{4}", "0.75" and "75%" as numbers ("75%" reads as 75)
const value = (s) => {
    const m = /\\frac\{(\d+)\}\{(\d+)\}|(\d+)\/(\d+)|(\d+(?:\.\d+)?)/.exec(s);
    return m[5] ? Number(m[5]) : Number(m[1] ?? m[3]) / Number(m[2] ?? m[4]);
};
const values = (c) => [...c.matchAll(/\$([^$]*)\$/g)].map(m => value(m[1]));
const sum = (list) => list.reduce((t, v) => t + v, 0);
const near = (a, b) => Math.abs(a - b) < 1e-6;
const area = (pts) => Math.abs(pts.reduce((t, [x, y], i) => { const [a, b] = pts[(i + 1) % pts.length]; return t + x * b - a * y; }, 0)) / 2;

const COLOUR = /\b(red|blue|green|yellow|orange|purple|white)\b/g;
const colours = (c) => c.match(COLOUR) || [];
// What a column of the graph is called in the question
const WORDS = { Walk: /\bwalks?\b/, Bus: /the bus/, Car: /by car/, Bike: /a bike/, Crime: /crime novel/, Sport: /about sport/, Travel: /about travel/, Poetry: /book of poems/ };
const asked = (d, c) => d.points.filter(p => (WORDS[p.x] || new RegExp(`\\b${p.x}\\b`, 'i')).test(c));
const columnTotal = (d) => sum(d.points.map(p => p.v));
const parts = (d, c) => d.parts.filter(p => new RegExp(`\\b${p.name}\\b`).test(c));
const dots = (d, keep) => sum(Object.entries(d.counts).filter(([v]) => keep(Number(v))).map(([, n]) => n));
const all = () => true;
// The chance of a colour (by name or first letter) or a number on a spinner
const chance = (d, keep) => sum(d.sectors.filter(s => keep(String(s.label))).map(s => s.share ?? 1)) / sum(d.sectors.map(s => s.share ?? 1));
const lands = (d, colour) => chance(d, l => l.toLowerCase() === colour || l === colour[0].toUpperCase());
const sections = (c) => Number(/\$(\d+)\$ (?:equal )?sections/.exec(c)[1]);

const questions = (op, difficulty, n = 1200) => {
    const out = [];
    for (let seed = 1; seed <= n; seed++) {
        const q = PICTURES[TOPIC][op].fn(mulberry32(seed * 37), difficulty, { stage: 'Stage 5' });
        if (q) out.push({ ...q, c: plain(q.clue) });
    }
    return out;
};
function tried(op, difficulty, answer) {
    const list = questions(op, difficulty);
    assert.ok(list.length > 1150, `${op}/${difficulty}: only ${list.length} questions`);
    for (const q of list) {
        const L = `${op}/${difficulty}: ${q.c} → ${q.answer} (${q.worked})`, d = q.diagram;
        if (d?.type === 'spinner') {
            for (const s of d.sectors) if (/\d/.test(s.s || '')) assert.equal(s.s, `${s.share}°`, `the angle is drawn as marked. ${L}`);
            if (/equal/.test(q.c)) assert.ok(d.sectors.length === sections(q.c) && d.sectors.every(s => s.share === undefined), L);
        }
        const e = answer(q.c, d, q);
        checkStructure({ id: 'x', topic: TOPIC, difficulty, notes: '', ...q }, L, assert);
        assert.ok(near(value(q.answer), e), `expected ${e}. ${L}`);
        assert.ok(near(value(q.answerDisplay), e), `shown as ${q.answerDisplay}, expected ${e}. ${L}`);
        if (/frac/.test(q.answerDisplay)) assert.ok(e > 0 && e < 1, L);
        assert.doesNotMatch(q.worked, /undefined|NaN|\d\.\d{5,}/, L);
    }
}

test('theoretical probability: spinners, grids and graphs', () => {
    tried('theoretical', 'Easy', (c, d) => {
        if (d.type === 'spinner') { const x = /(?:lands on|spinning a) \$(\d+)\$/.exec(c)[1]; return chance(d, l => l === x); }
        if (d.type === 'fraction') return d.shaded / 100;
        assert.equal(asked(d, c).length, 1, c);
        return asked(d, c)[0].v / columnTotal(d);
    });
});

test('theoretical probability: angles, surveys, dot plots, areas and expected results', () => {
    tried('theoretical', 'Medium', (c, d) => {
        if (d.type === 'spinner') {
            const p = lands(d, colours(c)[0]);
            return /spins|times/.test(c) ? p * values(c)[0] : p;
        }
        if (d.type === 'sector-graph') { assert.equal(parts(d, c).length, 2, c); return sum(parts(d, c).map(p => p.share)); }
        if (d.type === 'compound') return area(d.holes[0].pts) / area(d.pts);
        const [n, x] = values(c);
        assert.equal(dots(d, all), n, c);
        return dots(d, v => (/more than/.test(c) ? v > x : v < x)) / n;
    });
});

test('theoretical probability: unknown sectors, a dart board, a missing column, the mean, counters to add', () => {
    tried('theoretical', 'Hard', (c, d) => {
        if (!d) {
            // (r + x) / (r + b + x) = p
            const [r, b, p] = values(c), x = (p * (r + b) - r) / (1 - p);
            assert.ok(near((r + x) / (r + b + x), p), c);
            return x;
        }
        if (d.type === 'spinner') {
            const m = { twice: 2, 'three times': 3, 'four times': 4 }[/twice|three times|four times/.exec(c)[0]], [big, little, want] = colours(c), given = d.sectors.find(s => s.s);
            const g = (360 - given.share) / (m + 1);
            assert.ok(near(lands(d, big), m * g / 360) && near(lands(d, little), g / 360), c);
            return (want === big ? m * g : g) / 360;
        }
        if (d.type === 'compound') {
            const R = (d.pts[1][0] - d.pts[0][0]) / 2, r = d.holes[0].r;
            return /ring/.test(c) ? 1 - r * r / (R * R) : r * r / (R * R);
        }
        if (d.type === 'data-graph') {
            const p = values(c)[0], hidden = d.points.filter(x => x.v === null);
            assert.deepEqual(asked(d, c), hidden, c);
            return columnTotal(d) * p / (1 - p);
        }
        const n = dots(d, all), mean = sum(Object.entries(d.counts).map(([v, k]) => v * k)) / n;
        return dots(d, v => v > mean) / n;
    });
});

test('complementary events', () => {
    tried('complementary', 'Easy', (c, d) => {
        if (d.type === 'spinner') { const x = /not (?:land on )?\$(\d+)\$/.exec(c)[1]; return 1 - chance(d, l => l === x); }
        if (d.type === 'fraction') return 1 - d.shaded / 100;
        assert.equal(asked(d, c).length, 1, c);
        return 1 - asked(d, c)[0].v / columnTotal(d);
    });
    tried('complementary', 'Medium', (c, d) => {
        const as = (p) => (/percentage/.test(c) ? 100 * p : p);
        if (d.type === 'number-line') return as(1 - d.marks[0].v);
        if (d.type === 'spinner') { assert.deepEqual(d.sectors.filter(s => s.s).map(s => s.label.toLowerCase()), [colours(c).at(-1)], c); return 1 - lands(d, colours(c).at(-1)); }
        if (d.type === 'sector-graph') { assert.equal(parts(d, c).length, 1, c); return as(1 - parts(d, c)[0].share / 100); }
        const [n, x] = values(c);
        assert.equal(dots(d, all), n, c);
        return dots(d, v => v >= x) / n;
    });
    tried('complementary', 'Hard', (c, d, q) => {
        if (d) { assert.equal(d.sectors.find(s => s.s === '?').label.toLowerCase(), colours(c)[0], c); assert.ok(near(d.sectors.find(s => s.s === '?').share, Number(q.answer)), c); return 360 * (1 - values(c)[0]); }
        const v = values(c);
        if (/always/.test(c)) {
            const [, yes, no] = /as likely to be (.+?) as (.+?)\./.exec(c) || /is (on time|open|on|busy) is \$\d\$ times the probability that it is (.+?)\./.exec(c), want = /that it is (on time|late|open|closed|on|off|busy|free)[.?]$/.exec(c)[1];
            assert.ok([yes, no].includes(want), c);
            return (want === yes ? v[0] : 1) / (v[0] + 1);
        }
        if (/P\(|first three/.test(c)) {
            const p = 1 - sum([...c.matchAll(/\$([^$]*)\$/g)].map(m => (/%/.test(m[1]) ? value(m[1]) / 100 : value(m[1]))));
            return /percentage/.test(c) ? 100 * p : p;
        }
        if (/taken at random from a bag/.test(c)) { const N = v[1] / (1 - v[0]); return /not that colour/.test(c) ? N - v[1] : N; }
        return v[0] * v[1] * (1 - v[2]);
    });
});

test('experimental probability: graphs, dot plots and tables of results', () => {
    tried('experimental', 'Easy', (c, d) => {
        if (d.type === 'dot-plot') { const [n, f] = values(c); assert.equal(dots(d, all), n, c); return d.counts[f] / n; }
        const n = /\$(\d+)\$ times/.exec(c);
        if (n) assert.equal(columnTotal(d), Number(n[1]), c);
        return asked(d, c)[0].v / columnTotal(d);
    });
    tried('experimental', 'Medium', (c, d) => {
        if (d.type === 'dot-plot') {
            const n = values(c)[0], f = /a \$(\d)\$ rolled|number of \$(\d)\$s/.exec(c), k = d.counts[f[1] ?? f[2]];
            assert.equal(dots(d, all), n, c);
            if (/How many/.test(c)) assert.equal(/more times/.test(c), k > n / 6, c);
            return Math.abs(k - n / 6);
        }
        if (d.type === 'spinner') {
            const spins = Number(/In \$(\d+)\$ spins/.exec(c)[1]), got = Number(/\$(\d+)\$ times/.exec(c)[1]), want = spins * lands(d, colours(c)[0]);
            if (/How many/.test(c)) assert.equal(/more times/.test(c), got > want, c);
            return Math.abs(got - want);
        }
        const p = asked(d, c)[0].v / columnTotal(d);
        return /percentage/.test(c) ? 100 * p : p * values(c)[0];
    });
    tried('experimental', 'Hard', (c, d) => {
        if (d.type === 'data-graph') {
            const p = values(c)[0];
            assert.deepEqual(asked(d, c), d.points.filter(x => x.v === null), c);
            return columnTotal(d) * p / (1 - p);
        }
        const col = d.head.findIndex(h => h.toLowerCase() === colours(c).at(-1) || new RegExp(`(?:the|of) ${h.toLowerCase()} (?:sector|counters)`).test(c)), rows = d.rows.map(r => r.slice(1)), p = sum(rows.map(r => r[col - 1])) / sum(rows.flat());
        if (/angle|degrees/.test(c)) return 360 * p;
        if (/percentage/.test(c)) return 100 * p;
        return p * Number(/holds \$(\d+)\$ counters/.exec(c)[1]);
    });
});

const DIE = [[/a six/, x => x === 6], [/less than \$3\$/, x => x < 3], [/an even number/, x => x % 2 === 0], [/greater than \$2\$/, x => x > 2], [/less than \$6\$/, x => x < 6]];
test('two events: either outcome, two spins, a spinner and a die', () => {
    tried('multi-event', 'Easy', (c, d) => {
        if (d.type === 'spinner') { const [, x, y] = /\$(\d+)\$ or \$(\d+)\$/.exec(c); assert.notEqual(x, y); return chance(d, l => l === x || l === y); }
        assert.equal(asked(d, c).length, 2, c);
        return sum(asked(d, c).map(p => p.v)) / columnTotal(d);
    });
    tried('multi-event', 'Medium', (c, d) => {
        if (!d) { const [p, q] = values(c); return p * q / 100; }
        const p = lands(d, colours(c)[0]);
        return /die/.test(c) ? p * [1, 2, 3, 4, 5, 6].filter(DIE.find(([re]) => re.test(c))[1]).length / 6 : p * p;
    });
    tried('multi-event', 'Hard', (c, d) => {
        if (/total/.test(c)) {
            const n = d.sectors.length, T = values(c).find((v, i) => i > 0), list = d.sectors.flatMap(a => d.sectors.map(b => a.label + b.label));
            return list.filter(t => (/more|greater/.test(c) ? t > T : t === T)).length / (n * n);
        }
        if (/angle/.test(c)) return 360 * Math.sqrt(values(c)[0]);
        if (/at least/.test(c)) return 1 - (1 - lands(d, colours(c)[0])) ** 2;
        const same = sum([...new Set(d.sectors.map(s => s.label))].map(l => chance(d, x => x === l) ** 2));
        return /different/.test(c) ? 1 - same : same;
    });
});

test('tree diagrams: two counters taken from a bag', () => {
    const p = (s) => { const [n, d] = String(s).split('/').map(Number); return n / d; };
    // The two branches at each point add to 1, so one of them gives the other.
    const filled = (pair) => pair.map((b, i) => (b.p === '?' ? 1 - p(pair[1 - i].p) : p(b.p)));
    const paths = (d) => { const first = filled(d.first), second = d.second.map(filled); return (i, j) => first[i] * second[i][j]; };
    const at = (d, colour) => d.first.findIndex(b => b.l === colour[0].toUpperCase());
    for (const difficulty of ['Easy', 'Medium', 'Hard']) tried('replacement', difficulty, (c, d) => {
        const kept = /without replacement/.test(c), [[a, T], [m, U]] = [d.first[0].p, d.second[0][0].p].map(s => String(s).split('/').map(Number)), then = /(\w+) then (?!a )(\w+)/.exec(c);
        assert.equal(kept, difficulty !== 'Easy', c);
        if (/not simplified/.test(c)) {
            const shown = [...d.first, ...d.second.flat()].filter(b => b.p !== ''), [k, n] = String(shown[0].p).split('/').map(Number), after = d.second.findIndex(pair => pair.includes(shown[0]));
            assert.equal(shown.length, 1, c);
            const [x, y] = colours(c), seen = [x, y].find(w => w[0].toUpperCase() === shown[0].l), start = d.first[after].l === shown[0].l ? k + 1 : k, other = /How many (\w+) counters were/.exec(c);
            if (!other || other[1] === 'counters') return n + 1;
            assert.notEqual(other[1], seen, c);
            return n + 1 - start;
        }
        if (T && U) assert.ok(kept ? U === T - 1 && m === a - 1 : U === T && m === a, c);
        const q = paths(d);
        if (then) return q(at(d, then[1]), at(d, then[2]));
        if (/missing probability|question mark/.test(c)) { const pair = d.second.find(s => s.some(b => b.p === '?')); return 1 - p(pair.find(b => b.p !== '?').p); }
        return /different|each colour/.test(c) ? q(0, 1) + q(1, 0) : q(0, 0) + q(1, 1);
    });
});

test('every kind of question turns up, with its picture', () => {
    const want = {
        theoretical: ['spinner', 'fraction', 'data-graph', 'sector-graph', 'dot-plot', 'compound'], complementary: ['spinner', 'fraction', 'data-graph', 'number-line', 'sector-graph', 'dot-plot'],
        experimental: ['data-graph', 'dot-plot', 'spinner', 'table'], 'multi-event': ['spinner', 'data-graph'], replacement: ['tree'],
    };
    for (const [op, types] of Object.entries(want)) {
        const seen = new Set(DIFFS.flatMap(d => questions(op, d, 200).map(q => q.diagram?.type)));
        for (const t of types) assert.ok(seen.has(t), `${op}: no ${t}`);
    }
});

// ── The older questions ──────────────────────────────────────────────────────
test('the older questions: results in a table, believable numbers and sentences that read well', () => {
    keepVariantsOf(TOPIC, PROBABILITY);
    const list = (op, difficulty, make = gen, extra = {}) => Array.from({ length: 60 }, (_, i) => make({ topic: TOPIC, difficulty, count: 8, seed: (i + 1) * 131, subOpsFilter: { [TOPIC]: [op] }, ...extra })).flat();

    for (const difficulty of ['Easy', 'Medium']) {
        const tables = list('experimental', difficulty).filter(q => q.diagram?.type === 'table');
        assert.ok(tables.length > 60, `${difficulty}: only ${tables.length} tables of results`);
        for (const q of tables) {
            const c = plain(q.clue), v = q.diagram.rows[0].slice(1), i = q.diagram.head.slice(1).indexOf(/"([^"]+)"/.exec(c)[1]), n = values(c)[0], next = /next \$(\d+)\$/.exec(c);
            assert.equal(sum(v), n, c);
            assert.ok(n % 5 === 0 || n % 12 === 0, `a round number of trials: ${c}`);
            if (next) assert.equal(Number(q.answer), Math.round(v[i] / n * next[1]), c);
            else assert.ok(near(value(q.answer), v[i] / n), `${c} → ${q.answer}`);
        }
    }
    for (const q of [...list('experimental', 'Easy'), ...list('experimental', 'Medium'), ...list('experimental', 'Hard')]) assert.doesNotMatch(q.clue, /An experiment was repeated|—/, q.clue);

    // The frequency list belonged to experimental probability, and one step was too little for Hard.
    for (const q of list('theoretical', 'Hard')) {
        assert.doesNotMatch(q.clue, /outcomes and frequencies/, q.clue);
        const bag = /^A bag has/.test(q.clue);
        if (bag) assert.match(q.clue, /taken out|lost/, q.clue);
        const only = /only (\w+) and (\w+) marbles|bag of (\w+) and (\w+) marbles/.test(q.clue);
        if (only) { const p = value(/\\frac\{\d+\}\{\d+\}/.exec(q.clue)[0]), red = Number(/\$(\d+)\$/.exec(q.clue)[1]), N = red / p; assert.ok(near(Number(q.answer), /in the bag\?/.test(q.clue) ? N : N - red), q.clue); }
    }
    for (const q of list('complementary', 'Medium')) assert.doesNotMatch(q.clue, /not (a bus|a defective|passing|rain tomorrow)|marbles and \$1\$ are/i, q.clue);

    const path = { includePath: true };
    for (const difficulty of DIFFS) {
        for (const q of list('two-way', difficulty, genStage5, path)) assert.doesNotMatch(q.clue, /students in a class|A class of|from one class/, q.clue);
        for (const q of list('venn', difficulty, genStage5, path)) assert.doesNotMatch(`${q.clue} ${q.diagram?.labels}`, /coffee(?!.*tea)[^]*(basketball|cricket|science)|tea[^]*(tennis|football|maths)/i, q.clue);
    }
    const hard = list('multi-event', 'Hard', genStage5);
    for (const q of hard) {
        assert.doesNotMatch(q.clue, /the die shows (green|yellow|black)|(^|\s)A coin has P/, q.clue);
        const m = /P\(at least one (?:head|success)\) as a fraction/.test(plain(q.clue)) && /\\frac\{(\d+)\}\{(\d+)\}/.exec(q.clue);
        if (m) { const n = Number(/\$(\d)\$ (?:times|independent)/.exec(q.clue)[1]); assert.ok(near(value(q.answer), 1 - (1 - m[1] / m[2]) ** n), `${q.clue} → ${q.answer}`); }
    }
    assert.ok(hard.some(q => /at least one/.test(plain(q.clue))), 'at least one never appears');
});
