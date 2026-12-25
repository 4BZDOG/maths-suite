// The written questions on quadratic equations, pairs of equations and inequalities (generators/topics/algebra/
// quadratics.js, pairs.js and inequalities.js). Every answer is worked out again from the clue: an equation by trying
// values in it, a story from its own numbers, and an inequality at 521 values of its letter.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../../generators/genUtils.js';
import { quadraticSolve } from '../../generators/topics/algebra/quadratics.js';
import { algebraPairs, equationPairs } from '../../generators/topics/algebra/pairs.js';
import { inequality } from '../../generators/topics/algebra/inequalities.js';
import { maths, value } from '../_drawings.mjs';

const LEVELS = ['Easy', 'Medium', 'Hard'], SEEDS = 600;
const SKILLS = { quadraticSolve, algebraPairs, equationPairs, inequality };
const each = (name, check) => {
    for (const diff of LEVELS) for (let s = 1; s <= SEEDS; s++) {
        const q = SKILLS[name](mulberry32(s * 7919), diff);
        if (q) check(q, `${name} ${diff}: ${q.clue} → ${q.answerDisplay}`, diff);
        else assert.ok(s % 10, `${name} ${diff} is often empty`);
    }
};
const near = (a, b) => Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(b));
const close = (a, b, msg) => assert.ok(near(a, b), `${msg}: ${a} is not ${b}`);
const numbers = (s) => maths(s).filter(m => /^(?:\\\$)?-?[\d.\\,]+$/.test(m)).map(m => Number(m.replace(/\\\$|\\,/g, '')));

// ── Quadratic equations ──────────────────────────────────────────────────────
/** Every fraction from -40 to 40, with a denominator up to 5, that makes the rule zero. */
function roots(f) {
    const out = [];
    for (let q = 1; q <= 5; q++) for (let p = -40 * q; p <= 40 * q; p++) {
        const x = p / q;
        if (near(f(x) + 1, 1) && !out.some(r => near(r, x))) out.push(x);
    }
    return out.sort((a, b) => a - b);
}
const equal = (eq, more = {}) => { const [l, r] = eq.split(' = '); return (x) => value(l, { ...more, x }) - value(r, { ...more, x }); };
const solutions = (answer) => (answer.startsWith('±') ? [-Number(answer.slice(1)), Number(answer.slice(1))] : answer.match(/x=(.+)$/)[1].split(',').map(s => { const [p, q = 1] = s.split('/').map(Number); return p / q; }));
/** The equation in a story, from its numbers. */
function story(clue) {
    const n = numbers(clue);
    if (/^Think of a number/.test(clue)) return (x) => x * x + n[0] - n[1];
    if (/^The square of a number \$x\$ is \$\d+\$ more than/.test(clue)) return (x) => x * x - n[0] - (/twice/.test(clue) ? 2 : n[1]) * x;
    if (/^The square of a number/.test(clue)) return (x) => x * x - n[0];
    const gap = /differ by/.test(clue) ? n[0] : /consecutive (?:odd|even)/.test(clue) ? 2 : 1;
    assert.match(clue, /^The product of two/);
    return (x) => x * (x + gap) - n.at(-1);
}
test('quadratic equations: every solution is found, and nothing else', () => {
    const forms = new Set();
    each('quadraticSolve', (q, note) => {
        const eq = maths(q.clue).find(m => /=/.test(m)), one = q.clue.match(/^One solution of \$(.+?)\$ is \$x = (-?\d+)\$/);
        if (one) {
            const [, body, r] = one, k = q.answer.match(/^k=(-?\d+),/)?.[1], all = roots(equal(body, k ? { k: Number(k) } : {}));
            assert.equal(/k/.test(body), !!k, note);
            assert.deepEqual(all, [Number(r), ...solutions(q.answer)].sort((a, b) => a - b), note);
            return;
        }
        const f = eq ? equal(eq) : story(q.clue), all = roots(eq && /\{x\}/.test(eq) ? x => (x ? f(x) : 1) : f), given = solutions(q.answer);
        assert.equal(given.length, all.length, `${note}: the solutions are ${all}`);
        given.forEach((x, i) => close(x, all[i], note));
        // the smaller solution is written first, and a negative story number says which integers it means
        if (/odd|even/.test(q.clue)) assert.ok(given.every(x => (x % 2 !== 0) === /odd/.test(q.clue)), note);
        if (eq) forms.add(eq.replace(/\d+/g, '#').replace(/#x/g, 'x').replace(/-/g, '+'));
    });
    assert.ok(forms.size >= 18, `${forms.size} forms of equation`);
});
test('quadratic equations: Easy needs a root or gives the factors, Medium has a leading 1, Hard needs tidying', () => {
    let minus = 0, fractions = 0;
    each('quadraticSolve', (q, note, diff) => {
        const eq = maths(q.clue).find(m => /=/.test(m) && /x/.test(m));
        if (diff === 'Easy' && eq) assert.match(eq, /^\d*x\^2(?: [+-] \d+)? = \d+$|^(?:x|\(x [+-] \d+\))\(x [+-] \d+\) = 0$/, note);
        if (diff === 'Medium') { assert.match(eq, /^x\^2|^\(x [+-] \d+\)\^2 = /, note); if (/x=.*-/.test(q.answer)) minus++; }
        if (diff === 'Hard' && eq && !/^One solution/.test(q.clue)) assert.ok(!/^x\^2.* = 0$/.test(eq), `${note} is ready to factorise`);
        if (/\/\d/.test(q.answer)) fractions++;
        if (/actoris/.test(q.clue)) assert.match(eq, / = 0$/, note);
    });
    assert.ok(minus > SEEDS / 3, `${minus} Medium questions with a negative solution`);
    assert.ok(fractions > SEEDS / 20, `${fractions} Hard questions with a fraction`);
});

// ── Pairs of equations ───────────────────────────────────────────────────────
/** [a, b, r] for ax + by = r, from an equation in x and y. */
function row(eq) {
    const [l, r] = eq.split(' = '), f = (x, y) => value(l, { x, y }) - value(r, { x, y }), c = f(0, 0);
    close(f(2, 3), 2 * (f(1, 0) - c) + 3 * (f(0, 1) - c) + c, `${eq} is a straight line`);
    return [f(1, 0) - c, f(0, 1) - c, -c];
}
const solve = ([a, b, r], [c, d, s]) => { const det = a * d - b * c; assert.ok(Math.abs(det) > 1e-9, 'one point'); return [(r * d - s * b) / det, (a * s - c * r) / det]; };
/** The two equations behind each story, from the numbers in it. */
const STORIES = [
    [/together cost|altogether\. There are|cut into two pieces|^Two numbers add to/, ([t, d]) => [[1, 1, t], [1, -1, d]]],
    [/as many/, ([t, m = 2]) => [[1, 1, t], [m, -1, 0]]],
    [/same prices/, ([a, b, r, c, d, s]) => [[a, b, r], [c, d, s]]],
    [/^Two numbers, \$x\$ and \$y\$, add/, (n, clue) => [[1, 1, n[0]], [...times(clue), n[1]]]],
    [/^The number \$x\$ is/, (n, clue) => [[1, -1, n[0]], [...times(clue), n[1]]]],
    [/plus the same amount/, ([r, a, s, c]) => [[a, 1, r], [c, 1, s]]],
    [/tickets were sold/, ([a, b, n, r]) => [[1, 1, n], [a, b, r]]],
    [/coins, all/, ([n, a, b, r]) => [[1, 1, n], [a, b, 100 * r]]],
    [/people's ages/, ([t, n], clue) => { const k = /twice/.test(clue) ? 2 : 3; return [[1, 1, t], [1, -k, (k - 1) * n]]; }],
    [/legs|wheels/, ([n, r], clue) => [[1, 1, n], [2, /tricycles/.test(clue) ? 3 : 4, r]]],
    [/^A boat/, ([t, D, u]) => [[t, t, D], [u, -u, D]]],
    [/^A shop mixes/, ([a, b, n, p]) => [[1, 1, n], [a, b, n * p]]],
    [/digits/, ([t, d]) => [[1, 1, t], [-9, 9, d]]],
    [/ratio/, ([n], clue) => { const [[a, b], [c, d]] = [...clue.matchAll(/(\d+):(\d+)/g)].map(m => [+m[1], +m[2]]); return [[b, -a, 0], [d, -c, n * (c - d)]]; }],
];
const times = (clue) => { const words = ['twice', 'three times', 'four times', 'five times'], [a, b] = clue.toLowerCase().match(/twice|three times|four times|five times/g); return [words.indexOf(a) + 2, words.indexOf(b) + 2]; };
test('pairs of equations: x and y fit both equations, or both facts in the story', () => {
    const seen = new Set();
    for (const name of ['algebraPairs', 'equationPairs']) each(name, (q, note) => {
        const eqs = maths(q.clue).filter(m => / = /.test(m)), [, x, y] = q.answer.match(/^x=(-?\d+),y=(-?\d+)$/).map(Number);
        let rows = eqs.map(row);
        if (!eqs.length) {
            const i = STORIES.findIndex(([words]) => words.test(q.clue));
            assert.ok(i >= 0, `${note}: no check for this story`);
            seen.add(i);
            rows = STORIES[i][1](numbers(q.clue), q.clue);
        }
        assert.equal(rows.length, 2, note);
        const [u, v] = solve(...rows);
        close(x, u, note);
        close(y, v, note);
        assert.equal(q.answerDisplay, `$x = ${x},\\ y = ${y}$`, note);
        if (q.diagram) q.diagram.lines.forEach(({ m, c }, i) => close(-rows[i][0] / rows[i][1], m, note) || close(m * x + c, y, note));
        else if (name === 'equationPairs' && !eqs.length && !/numbers/.test(q.clue)) assert.ok(x > 0 && y > 0, `${note}: a price, age or number of things`);
    });
    assert.equal(seen.size, STORIES.length, `stories seen: ${[...seen]}`);
});
const lcm = (a, b) => { let g = a, h = b; while (h) [g, h] = [h, g % h]; return a * b / g; };
/** The fewest equations that have to be multiplied before a letter can be removed. */
const multiplied = ([a, b], [c, d]) => Math.min(...[[a, c], [b, d]].map(p => p.map(Math.abs)).filter(p => p[0] && p[1]).map(([m, n]) => (lcm(m, n) > m) + (lcm(m, n) > n)));
test('pairs of equations: the amount of multiplying goes up with the level', () => {
    const counts = { Easy: {}, Medium: {}, Hard: {} };
    each('algebraPairs', (q, note, diff) => {
        const eqs = maths(q.clue).filter(m => / = /.test(m)), standard = eqs.every(e => /x.*y = -?\d+$/.test(e) && !/[(f]/.test(e)), n = standard ? multiplied(...eqs.map(row)) : 'other';
        counts[diff][n] = (counts[diff][n] || 0) + 1;
        if (n === 'other' && diff !== 'Hard') assert.ok(eqs.some(e => /^y = /.test(e)), note);
        const said = (q.worked.match(/Multiply|Substitute|Both expressions|Clear|Rearrange|Expand|Add the|^Subtract/) || [])[0];
        assert.ok(said, `${note} | ${q.worked}`);
        if (n === 1) assert.match(q.worked, /Multiply \$.+?\$ by \$\d+\$: /, note);
        if (n === 2) assert.match(q.worked, /Multiply the first equation by \$\d+\$ and the second by \$\d+\$/, note);
    });
    assert.deepEqual(Object.keys(counts.Easy).sort(), ['0', 'other']);
    assert.deepEqual(Object.keys(counts.Medium).sort(), ['1', 'other']);
    assert.deepEqual(Object.keys(counts.Hard).sort(), ['2', 'other']);
});

// ── Inequalities ─────────────────────────────────────────────────────────────
const POINTS = Array.from({ length: 521 }, (_, i) => i / 4 - 65);
const SIGN = { '<': (a, b) => a < b - 1e-9, '>': (a, b) => a > b + 1e-9, '≤': (a, b) => a <= b + 1e-9, '≥': (a, b) => a >= b - 1e-9 };
/** True for the values of the letter that fit "2x + 3 \leq 11" or "-1 < x \leq 4". */
function fits(text) {
    const parts = text.replace(/\\leq/g, '≤').replace(/\\geq/g, '≥').split(/\s*([<>≤≥])\s*/), v = text.replace(/\\[a-z]+/g, '').match(/[a-z]/)[0];
    return (t) => parts.every((s, i) => i % 2 === 0 || SIGN[s](value(parts[i - 1], { [v]: t }), value(parts[i + 1], { [v]: t })));
}
test('inequalities: the answer is true for exactly the values that fit the clue', () => {
    each('inequality', (q, note) => {
        const said = maths(q.clue).find(m => /[<>]|\\leq|\\geq/.test(m)), n = numbers(q.clue), ints = Array.from({ length: 121 }, (_, i) => i - 60);
        const holds = said ? fits(said)
            : /is added to a number/.test(q.clue) ? t => SIGN[/at most/.test(q.clue) ? '≤' : '≥'](t + n[0], n[1])
                : /to spend/.test(q.clue) ? t => n[0] >= n[1] + n[2] * t - 1e-9
                    : t => n[0] + n[1] * t < n[2] + n[3] * t - 1e-9;
        if (/integer/.test(q.clue)) {
            const all = ints.filter(holds), want = /smallest/.test(q.clue) ? all[0] : /largest/.test(q.clue) ? all.at(-1) : /How many|Count/.test(q.clue) ? all.length : all.join(', ');
            assert.equal(q.answer, String(want), note);
            return;
        }
        const set = fits(q.answerDisplay.slice(1, -1));
        for (const t of POINTS) assert.equal(set(t), holds(t), `${note}, at ${t}`);
        assert.equal(q.answer, q.answerDisplay.slice(1, -1).replace(/ \\leq /g, '≤').replace(/ \\geq /g, '≥').replace(/ /g, ''), note);
    });
});
test('inequalities: the sign turns around only from Medium, and Hard adds a second idea', () => {
    each('inequality', (q, note, diff) => {
        const turns = /reverses/.test(q.worked), said = maths(q.clue).find(m => /[<>]|\\leq|\\geq/.test(m)) || '';
        if (diff === 'Easy') assert.ok(!turns, note);
        if (diff === 'Hard' && said) {
            const two = (said.match(/[<>]|\\leq|\\geq/g) || []).length === 2, both = (said.replace(/\\[a-z]+/g, '').match(/[a-z]/g) || []).length === 2;
            assert.ok(two || both || /integer/.test(q.clue) || /frac\{\d+ - /.test(said), note);
        }
    });
});

// ── All of them ──────────────────────────────────────────────────────────────
test('the working is written properly and reaches the answer', () => {
    for (const name of Object.keys(SKILLS)) each(name, (q, note) => {
        const text = `${q.clue} ${q.answerDisplay} ${q.worked}`;
        assert.ok(!/undefined|NaN|null|Infinity/.test(text), note);
        assert.ok(!/[+-] -|[+-] 0\b|(?<![\d.])1[a-z]|\+ \+/.test(text.replace(/\\\w+/g, '')), `${note} | ${q.worked}`);
        assert.ok(!/\ba [aeio][a-z]/.test(q.clue), note);
        for (const n of q.answerDisplay.match(/\d+/g)) assert.ok(q.worked.includes(n), `${note} | ${q.worked}`);
    });
});
