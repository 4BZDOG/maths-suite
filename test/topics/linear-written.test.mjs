// The written questions on number patterns, intercepts and linear models (generators/topics/algebra/patterns.js and
// models.js). Every answer is worked out again from the clue: a pattern from its first terms, an intercept by putting
// 0 into the equation, and a cost from the fee and the rate in its own words.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../../generators/genUtils.js';
import { TOPICS } from '../../generators/topics/index.js';
import { maths, value } from '../_drawings.mjs';

const LEVELS = ['Easy', 'Medium', 'Hard'], STAGES = ['Stage 4', 'Stage 5'], SEEDS = 700, OPS = TOPICS['Linear Relationships'].ops;
const each = (op, check, stages = STAGES) => {
    for (const stage of stages) for (const diff of LEVELS) for (let s = 1; s <= SEEDS; s++) {
        const q = OPS[op](mulberry32(s * 7919), diff, { stage });
        assert.ok(q, `${op} ${diff} ${stage} is empty for seed ${s}`);
        check(q, `${op} ${stage} ${diff}: ${q.clue} → ${q.answerDisplay}`, diff, stage);
    }
};
const near = (a, b) => Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(b));
const close = (a, b, msg) => assert.ok(near(a, b), `${msg}: ${a} is not ${b}`);
const plain = (s) => String(s).replace(/\\\$|\\,|\\%/g, '');
/** The plain numbers in a clue, in order: 5, -3, $\$1\,200$ and $60\%$. */
const numbers = (s) => maths(s).map(plain).filter(m => /^-?[\d.]+$/.test(m)).map(Number);
const money = (s) => maths(s).filter(m => /^\\\$/.test(m)).map(m => Number(plain(m)));
const counts = (s) => maths(s).filter(m => /^\d+$/.test(m)).map(Number);
/** The right-hand side of an equation such as T=3n + 1, as a function of its letter. */
const right = (eq) => { const [l, r] = eq.replace(/\s/g, '').split('='), v = r.replace(/\\[a-z]+/g, '').match(/[a-z]/)?.[0]; return { V: l, v, at: (x) => value(r, v ? { [v]: x } : {}) }; };
const option = (q) => q.clue.split('\n').find(l => l.startsWith(`(${q.answer})`)).slice(4);
const options = (q) => q.clue.split('\n').filter(l => /^\([A-D]\) /.test(l)).map(l => l.slice(4));

// ── Number patterns ──────────────────────────────────────────────────────────
const SIDES = { triangles: 3, squares: 4, pentagons: 5, hexagons: 6, octagons: 8 };
/** The pattern in a clue as { a, b } for a × n + b, from its listed terms, its rule, its story or its shapes. */
function patternIn(clue) {
    const list = maths(clue).find(m => /^-?\d+, .*\\dots$/.test(m));
    if (list) {
        const t = list.split(', ').slice(0, -1).map(Number), a = t[1] - t[0];
        assert.ok(t.every((v, i) => v === t[0] + a * i), `the terms go up evenly: ${clue}`);
        return { a, b: t[0] - a };
    }
    const shape = Object.keys(SIDES).find(s => new RegExp(`\\b${s}\\b`).test(clue));
    if (shape) return { a: SIDES[shape] - 1, b: 1 };
    const rule = maths(clue).find(m => /^(?:T = )?\d*n [+-] \d+$/.test(m));
    if (rule) { const r = right(rule.includes('=') ? rule : `T=${rule}`); return { a: r.at(1) - r.at(0), b: r.at(0) }; }
    const story = clue.match(/(?:has|reads|for) \$(\d+)\$ (?:seats|bricks|minutes|pages).+? (?:has|adds|reads) \$(\d+)\$ (?:more|minutes)/);
    assert.ok(story, `no pattern found in "${clue}"`);
    return { a: Number(story[2]), b: Number(story[1]) - Number(story[2]) };
}
const same = (eq, { a, b }, note) => { const r = right(eq); for (const n of [1, 2, 7]) close(r.at(n), a * n + b, note); };
test('number patterns: every answer follows from the terms in the clue', () => {
    each('pattern-rule', (q, note) => {
        const { clue, answer } = q, n = counts(clue);
        const boxed = maths(clue).find(m => /\\square/.test(m));
        if (boxed) {
            const cells = boxed.split(', '), known = cells.map((c, i) => [i, Number(c)]).filter(([, v]) => !Number.isNaN(v)), [i, v] = known[0], [j, w] = known.at(-1), a = (w - v) / (j - i);
            assert.ok(Number.isInteger(a), note);
            known.forEach(([k, x]) => close(x, v + a * (k - i), note));
            assert.equal(answer, cells.map((c, k) => [c, v + a * (k - i)]).filter(([c]) => c === '\\square').map(([, x]) => x).join(', '), note);
            return;
        }
        const two = clue.match(/(?:Its|term) \$?(\d+)(?:th|st|nd|rd)?(?: term)?\$? is \$(\d+)\$ and (?:its|term) \$?(\d+)(?:th|st|nd|rd)?(?: term)?\$? is \$(\d+)\$/);
        if (two) { const [p, P, r, R] = two.slice(1).map(Number), a = (R - P) / (r - p); return same(answer, { a, b: P - a * p }, note); }
        const p = patternIn(clue), at = (k) => p.a * k + p.b;
        if (/^\(A\)/m.test(clue)) {
            same(option(q).replace(/\$/g, ''), p, note);
            for (const o of options(q)) if (o !== option(q)) assert.ok([1, 2, 3].some(k => right(o.replace(/\$/g, '')).at(k) !== at(k)), `${note}: ${o} fits too`);
        } else if (/rule|formula|expression for/.test(clue) && /=/.test(answer)) same(answer, p, note);
        else if (/next two|two more/.test(clue)) assert.equal(answer, `${at(5)}, ${at(6)}`, note);
        else if (/first three terms|\$n = 3\$/.test(clue)) assert.equal(answer, [1, 2, 3].map(at).join(', '), note);
        else if (/yes or no/.test(clue)) { const k = (n.at(-1) - p.b) / p.a; assert.equal(answer, Number.isInteger(k) && k > 0 ? 'Yes' : 'No', note); }
        else if (/Which term|position of \$\d+\$ in|In what position|Which row|Counting from|In which week|On which day/.test(clue)) close(at(Number(answer.match(/\d+/)[0])), /pattern/.test(clue) ? n.find(v => v > 12) : n.at(-1), note);
        else if (/greater than \$0\$|last positive/.test(clue)) { assert.ok(Number(answer) > 0 && Number(answer) + p.a <= 0, note); assert.ok(Number.isInteger((Number(answer) - p.b) / p.a), note); }
        else if (/greater than|more than \$\d+\$\.$/.test(clue)) { const top = n.at(-1), v = Number(answer); assert.ok(v > top && v - p.a <= top, note); assert.ok(near(((v - p.b) / p.a) % 1, 0), note); }
        else if (/altogether/.test(clue)) { const k = n.at(-1); close(Number(answer), Array.from({ length: k }, (_, i) => at(i + 1)).reduce((s, v) => s + v, 0), note); }
        else { const k = Number(clue.match(/\$n = (\d+)\$/)?.[1] ?? clue.match(/\$(\d+)\$th/)?.[1] ?? n.at(-1)); close(Number(answer), at(k), note); }
    }, ['Stage 4']);
});
test('number patterns: Easy continues or uses a rule, and never asks for one with a constant', () => {
    each('pattern-rule', (q, note, diff) => {
        if (diff === 'Easy' && /=/.test(q.answer)) assert.match(q.answer, /^T=\d+n$/, note);
    }, ['Stage 4']);
});

// ── Intercepts ───────────────────────────────────────────────────────────────
/** Every equation in x and y in a clue, as a·x + b·y = c. */
const linesIn = (clue, k) => maths(clue).filter(m => /=/.test(m) && /[xy]/.test(m) && !/^[xy] = -?\d+$/.test(m)).map(m => {
    const [l, r] = m.split(' = '), f = (x, y) => value(l, { x, y, k }) - value(r, { x, y, k }), c = f(0, 0);
    return { p: f(1, 0) === c ? null : -c / (f(1, 0) - c), q: f(0, 1) === c ? null : -c / (f(0, 1) - c), f };
});
const points = (s) => [...s.matchAll(/\((-?[\d.]+),\s?(-?[\d.]+)\)/g)].map(m => [Number(m[1]), Number(m[2])]);
const quotient = (s) => { const [p, r = 1] = s.split('/').map(Number); return p / r; };
test('intercepts: every answer is where the line meets the axis', () => {
    each('intercepts', (q, note) => {
        const { clue, answer } = q, times = maths(clue).filter(m => /^[hWBS] = /.test(m));
        if (/first to/.test(clue)) {
            const t = times.map(m => { const r = right(m); return -r.at(0) / (r.at(1) - r.at(0)); }), [, who, gap] = answer.match(/^([AB]), (\d+)/);
            assert.equal(who, t[0] < t[1] ? 'A' : 'B', note);
            return close(Number(gap), Math.abs(t[0] - t[1]), note);
        }
        if (times.length) return close(Number(answer), right(times[0]).at(0), note);   // the amount at the start
        if (/After how many/.test(clue)) { const [F, r] = numbers(clue); return close(Number(answer) * r, F, note); }
        if (/area of/.test(clue) && !maths(clue).some(m => /=/.test(m))) { const [[x, y]] = points(clue); return close((x || y) * Number(answer) / 2, numbers(clue)[0], note); }
        if (/^\(A\)/m.test(clue)) { const c = Number(clue.match(/of \$(-?\d+)\$|\(0, (-?\d+)\)/).slice(1).find(Boolean)); const hits = options(q).filter(o => linesIn(o)[0].q === c); return assert.deepEqual(hits, [option(q)], note); }
        if (/\bk\b/.test(clue)) {
            const k = Number(answer), L = linesIn(clue, k), p = points(clue)[0]?.[0] ?? (L.length > 1 ? L[0].p : Number(clue.match(/of \$(-?\d+)\$/)[1]));
            return close(L.at(-1).p, p, note);
        }
        if (/passes through/.test(clue)) {
            const [[a, b], [c, d]] = points(clue), [[p], [, r]] = points(answer), m = (d - b) / (c - a);
            close(b + m * (p - a), 0, note);
            return close(b - m * a, r, note);
        }
        const [L] = linesIn(clue);
        if (/triangle/.test(clue)) return close(Number(answer), Math.abs(L.p * L.q) / 2, note);
        if (/distance from \$P\$/.test(clue)) return close(Number(answer), Math.hypot(L.p, L.q), note);
        if (/when \$x = /.test(clue)) { const x = Number(clue.match(/\$x = (-?\d+)\$/)[1]), y = Number(answer.match(/y=(-?\d+)/)[1]); close(L.f(x, y), 0, note); return assert.equal(/Yes$/.test(answer), y === 0, note); }
        const given = points(answer);
        if (given.length === 2) { close(given[0][0], L.p, note); return close(given[1][1], L.q, note); }
        const onX = /\$x\$-axis|x-intercept|\$x\$-intercept/.test(clue), want = onX ? L.p : L.q;
        close(given.length ? given[0][onX ? 0 : 1] : quotient(answer), want, note);
    });
});

// ── Linear models ────────────────────────────────────────────────────────────
/** What the words say about an amount: the fee or the start, and the change for each unit. */
const START = /(?:is|has|holds|charged to) \$(?:\\\$)?(\d+)(?:\\%)?\$.+?(?:by|at|loses|down|and|grows|adds) \$(?:\\\$)?(\d+)(?:\\%)?\$/;
const falls = (clue) => /burns down|drains|loses|comes down/.test(clue);
const LIMITS = { 'taxi': [6, 3], 'bike shop': [20, 12], 'kayak': [20, 28], 'plumber': [120, 130], 'electrician': [110, 120], 'gym': [90, 80], 'hall': [120, 65], 'printer': [100, 18], 'venue': [200, 35], 'removalist': [150, 180] };
test('linear models: every answer follows from the fee and the rate', () => {
    each('linear-models', (q, note, diff, stage) => {
        const { clue, answer } = q, C = money(clue), n = counts(clue), equation = maths(clue).find(m => /^[ChWBS] = .*[a-z]/.test(m));
        if (/Company A/.test(clue)) {
            const [F, r, G, s] = C, k = n[0];
            if (/cost the same/.test(clue)) { assert.equal(stage, 'Stage 5', note); return close(F + r * Number(answer.split(' ')[0]), G + s * Number(answer.split(' ')[0]), note); }
            const [, who, by] = answer.match(/^([AB]), \$(\d+)$/), a = F + r * k, b = G + s * k;
            assert.equal(who, a < b ? 'A' : 'B', note);
            return close(Number(by), Math.abs(a - b), note);
        }
        if (/goes down at a steady rate/.test(clue)) { const [v, t, w, u] = numbers(clue), d = (v - w) / (u - t); return close(Number(answer), t + v / d, note); }
        if (/same amount for each/.test(clue) && C.length === 2 && /and .+ costs/.test(clue)) {
            const [P, Q] = C, [a, b, c] = n, r = (Q - P) / (b - a), F = P - r * a;
            if (/=/.test(answer)) { const e = right(answer); close(e.at(0), F, note); return close(e.at(1), F + r, note); }
            return close(Number(answer), c ? F + r * c : F, note);
        }
        if (/^\(A\)/m.test(clue)) {
            const e = right(equation), t = n[0], good = option(q), said = Number(good.match(/= (-?\d+)\$/)[1]);
            assert.equal(said, e.at(t), note);
            assert.ok(said < 0 && /cannot be|below the ground/.test(good), note);
            return assert.equal(options(q).filter(o => /cannot be (?:negative|less)|below/.test(o)).length, 1, note);
        }
        if (equation) {
            const e = right(equation);
            if (/How much is the/.test(clue)) return close(Number(answer), e.at(0), note);
            if (/How much is charged per/.test(clue)) return close(Number(answer), e.at(1) - e.at(0), note);
            return close(Number(answer), e.at(Number(clue.match(/when \$[a-z] = (\d+)\$/)?.[1] ?? n[0])), note);
        }
        let F, r;
        if (/plus/.test(clue)) [F, r] = C;
        else if (/same amount for each/.test(clue)) { const [fee, all] = C; return close(fee + Number(answer) * n[0], all, note); }
        else if (/including/.test(clue)) { const [all, fee] = C; return close(fee + Number(answer) * n[0], all, note); }
        else { const s = clue.match(START); assert.ok(s, note); F = Number(s[1]); r = Number(s[2]) * (falls(clue) ? -1 : 1); }
        const at = (k) => F + r * k;
        if (/=/.test(answer)) { const e = right(answer); close(e.at(0), F, note); return close(e.at(1), at(1), note); }
        if (/greatest whole number/.test(clue)) { const [, k, left] = answer.match(/^(\d+) \w+, \$(\d+)$/).map(Number); close(at(k) + left, C[2], note); return assert.ok(left < r, note); }
        if (/bike that costs/.test(clue)) { const [, k, left] = answer.match(/^(\d+) weeks, \$(\d+)$/).map(Number); close(at(k) - left, C[2], note); return assert.ok(left > 0 && left < r, note); }
        if (/friends share/.test(clue)) return close(Number(answer) * n[0], at(n[1]), note);
        if (/off the total/.test(clue)) { const pc = Number(clue.match(/\$(\d+)\\%\$ off/)[1]); return close(Number(answer), at(n[0]) * (100 - pc) / 100, note); }
        if (/total cost was|customer paid/.test(clue)) return close(at(Number(answer)), C[2], note);
        if (/After how many|How long does it take/.test(clue)) return close(at(Number(answer)), numbers(clue).at(-1), note);
        close(Number(answer), at(n.at(-1)), note);
    });
});
test('linear models: every price is one a customer could meet', () => {
    let seen = 0;
    each('linear-models', (q, note) => {
        const who = Object.keys(LIMITS).find(k => new RegExp(k, 'i').test(q.clue)), C = money(q.clue);
        if (!who || !/ plus /.test(q.clue)) return;
        for (let i = 0; i + 1 < C.length && i < (/Company A/.test(q.clue) ? 4 : 2); i += 2) assert.ok(C[i] <= LIMITS[who][0] && C[i + 1] <= LIMITS[who][1], `${note}: ${C[i]} and ${C[i + 1]} for ${who}`);
        seen++;
    });
    assert.ok(seen > 800, `${seen} prices checked`);
});
test('the working is tidy and an equation in x is written as mx + c', () => {
    for (const op of ['pattern-rule', 'intercepts', 'linear-models']) each(op, (q, note) => {
        for (const s of [q.clue, q.worked, q.answerDisplay]) assert.doesNotMatch(s, /[+-] -|\+ 0(?![\d.])|\b1[a-z]\b|undefined|NaN|\$1\$ (?:hours|weeks|months|minutes|seconds|guests|shirts|dollars)\b/, note);
        assert.match(q.worked, /\d/, note);
    }, op === 'pattern-rule' ? ['Stage 4'] : STAGES);
});
