// =============================================================
// test/topics/exam-thin.test.mjs — verifies the exclusive options in
// generators/exam/thin.js. Every answer is recomputed from the clue text
// (maths spans evaluated by a small LaTeX reader) and from the diagram data
// (line equations, plotted points, table rows, distance–time points), never
// trusted from the generator.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { EXAM_OPS } from '../../generators/exam/thin.js';
import { mulberry32 } from '../../generators/genUtils.js';

const DIFFS = ['Easy', 'Medium', 'Hard'];
const SEEDS = 60;
const RAD = Math.PI / 180;
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;

// ---- maths readers ----------------------------------------------------------------
// The LaTeX subset the generator writes: digits, letters, (…)^{k}, \left( \right),
// \dfrac{…}{…}, juxtaposition and \times. Evaluated with the given variable values.
function evalLatex(src, env) {
    const s = src.replace(/\\left/g, '').replace(/\\right/g, '');
    let i = 0;
    const fail = (why) => { throw new Error(`${why} at ${i} in "${src}"`); };
    const ws = () => { while (s[i] === ' ') i++; };
    const expect = (ch) => { if (s[i] !== ch) fail(`expected ${ch}`); i++; };
    const group = () => { expect('{'); const v = expr(); expect('}'); return v; };
    const exp = () => {
        if (s[i] === '{') {
            i++;
            let neg = false;
            if (s[i] === '-') { neg = true; i++; }
            const j = i;
            while (/\d/.test(s[i] || '')) i++;
            if (j === i) fail('exponent digits');
            const n = Number(s.slice(j, i));
            expect('}');
            return neg ? -n : n;
        }
        const n = Number(s[i]);
        i++;
        return n;
    };
    const factor = () => {
        let base;
        if (s[i] === '(') { i++; base = expr(); expect(')'); }
        else if (s.startsWith('\\dfrac', i)) { i += 6; const a = group(); const b = group(); base = a / b; }
        else if (/\d/.test(s[i] || '')) { const j = i; while (/\d/.test(s[i] || '')) i++; base = Number(s.slice(j, i)); }
        else if (/[a-z]/.test(s[i] || '')) {
            if (!(s[i] in env)) fail(`unbound ${s[i]}`);
            base = env[s[i]]; i++;
        } else fail('factor');
        ws();
        if (s[i] === '^') { i++; base = base ** exp(); }
        return base;
    };
    const term = () => {
        let v = 1, any = false;
        ws();
        while (i < s.length && /[0-9a-z(\\]/.test(s[i]) && !s.startsWith('\\times', i)) {
            v *= factor(); any = true; ws();
        }
        if (!any) fail('term');
        return v;
    };
    function expr() {
        let v = term();
        ws();
        while (s.startsWith('\\times', i)) { i += 6; v *= term(); ws(); }
        return v;
    }
    const out = expr();
    if (i !== s.length) fail('trailing text');
    return out;
}

// Plain answer such as "6a^3/(y^4)", "1/(4x^2)", "-27/2", "1" evaluated with the variables.
function evalPlain(plain, env) {
    const side = (t) => {
        let body = t.replace(/[()]/g, '');
        let sign = 1;
        if (body.startsWith('-')) { sign = -1; body = body.slice(1); }
        let v = sign;
        for (const m of body.matchAll(/(\d+)|([a-z])(?:\^(\d+))?/g)) {
            if (m[1] !== undefined) v *= Number(m[1]);
            else {
                assert.ok(m[2] in env, `answer variable ${m[2]} bound in "${plain}"`);
                v *= env[m[2]] ** Number(m[3] || 1);
            }
        }
        return v;
    };
    const [num, den] = plain.includes('/') ? plain.split('/') : [plain, '1'];
    return side(num) / side(den);
}

const ENVS = [
    { a: 2, b: 3, x: 5, y: 7, m: 11, p: 13 },
    { a: 3, b: -2, x: -1, y: 4, m: 2, p: -5 },
];
const spans = (clue) => [...clue.matchAll(/\$([^$]*)\$/g)].map(m => m[1]);
const fracVal = (t) => {
    const m = t.match(/^(-?)(\d+)\/(\d+)$/);
    if (m) return (m[1] ? -1 : 1) * Number(m[2]) / Number(m[3]);
    return Number(t);
};

// Strip "to 1 d.p." style rounding phrases before reading numbers from a clue.
const stripRounding = (clue) => clue.replace(/(?:to\s+)?(?:1|one)\s+(?:d\.p\.|decimal place|decimal)/gi, '');

// ---- per-key verifiers ----------------------------------------------------------------
function verifyLinear(q, diff) {
    const d = q.diagram;
    assert.ok(d && d.essential, `linear diagram essential: "${q.clue}"`);
    if (diff === 'Easy') {
        assert.equal(d.type, 'line-graph', 'easy linear uses the line graph');
        assert.equal(d.lines.length, 1);
        assert.equal(d.points.length, 0, 'easy graph has no marked points');
        const mm = q.answer.match(/^m=(-?\d+(?:\/\d+)?), c=(-?\d+)$/);
        assert.ok(mm, `easy answer format: "${q.answer}"`);
        assert.ok(near(fracVal(mm[1]), d.lines[0].m), `gradient read from graph: "${q.answer}" vs ${d.lines[0].m}`);
        assert.equal(Number(mm[2]), d.lines[0].c, `intercept read from graph: "${q.answer}"`);
        assert.ok(d.lines[0].c !== 0, 'intercept is not the origin');
        return;
    }
    if (diff === 'Medium') {
        assert.equal(d.type, 'number-plane', 'medium linear uses the number plane');
        const [[x1, y1], [x2, y2]] = d.pts;
        assert.ok(x1 !== 0 && x2 !== 0, 'no plotted point on the y-axis (the intercept is not given away)');
        const m = (y2 - y1) / (x2 - x1), c = y1 - m * x1;
        const mm = q.answer.match(/^y=(\(-?\d+\/\d+\)|-?\d*)x([+-]\d+)?$/);
        assert.ok(mm, `medium answer format: "${q.answer}"`);
        const gm = mm[1] === '' ? 1 : mm[1] === '-' ? -1 : mm[1].startsWith('(') ? fracVal(mm[1].slice(1, -1)) : Number(mm[1]);
        const gc = mm[2] ? Number(mm[2]) : 0;
        assert.ok(near(gm, m), `equation gradient: "${q.answer}" vs ${m}`);
        assert.ok(near(gc, c), `equation intercept: "${q.answer}" vs ${c}`);
        return;
    }
    // Hard: comparison of two lines
    assert.equal(d.type, 'line-graph');
    assert.equal(d.lines.length, 2);
    const [A, B] = d.lines;
    assert.deepEqual([A.label, B.label], ['A', 'B']);
    if (/^[AB]$/.test(q.answer)) {
        const steeper = Math.abs(A.m) > Math.abs(B.m) ? 'A' : 'B';
        assert.ok(Math.abs(A.m) !== Math.abs(B.m), 'steeper has a unique answer');
        assert.equal(q.answer, steeper, `steeper line: "${q.clue}"`);
        assert.equal(q.answerDisplay, `Line ${steeper}`);
    } else {
        const mm = q.answer.match(/^\((-?\d+), (-?\d+)\)$/);
        assert.ok(mm, `intersection answer format: "${q.answer}"`);
        const x = (B.c - A.c) / (A.m - B.m) + 0, y = A.m * x + A.c + 0;
        assert.ok(Number.isInteger(x) && Number.isInteger(y), 'lines cross at a whole-number point');
        assert.deepEqual([Number(mm[1]), Number(mm[2])], [x, y], `intersection: "${q.answer}"`);
    }
}

function verifyTrig(q, diff) {
    const clue = stripRounding(q.clue);
    const d = q.diagram;
    const nums = (re) => { const m = clue.match(re); return m ? Number(m[1]) : null; };
    if (diff === 'Easy') {
        assert.equal(d.kind, 'elevation');
        const { dist, angle, height } = d;
        assert.ok(clue.includes(`$${dist}$ m`) && clue.includes(`$${angle}$°`), `easy clue states the data: "${q.clue}"`);
        assert.equal(Number(q.answer), Math.round(height), 'easy height rounds to the answer');
        assert.equal(Math.round(dist * Math.tan(angle * RAD)), Number(q.answer), `height = d tan θ: "${q.clue}"`);
        return;
    }
    if (diff === 'Medium') {
        if (d.type === 'right-triangle-trig') {
            const th = Math.asin(d.opp / d.hyp) / RAD;
            assert.ok(clue.includes(`$${d.opp}$ m`) && clue.includes(`$${d.hyp}$ m`), `kite data stated: "${q.clue}"`);
            assert.equal(q.answer, `${Math.round(th)}°`, `sin θ = H/L: "${q.clue}"`);
        } else {
            assert.equal(d.kind, 'depression');
            const th = Math.atan(d.height / d.dist) / RAD;
            assert.ok(clue.includes(`$${d.height}$ m`) && clue.includes(`$${d.dist}$ m`), `lookout data stated: "${q.clue}"`);
            assert.equal(q.answer, `${Math.round(th)}°`, `tan θ = h/d: "${q.clue}"`);
        }
        return;
    }
    // Hard: two steps, from the clue text only
    const e = Number(clue.match(/\$([\d.]+)\$ m above/)[1]);
    const th = Number(clue.match(/\$(\d+)\$°/)[1]);
    if (/decimal|1 d\.p|d\.p\./.test(q.clue) || /decimal place/.test(q.clue)) {
        const dd = Number(clue.match(/\$(\d+)\$ m (?:from|away)/)[1]);
        const h = e + dd * Math.tan(th * RAD);
        assert.ok(Math.abs(Number(q.answer) - h) <= 0.05 + 1e-9, `eye-height building: "${q.clue}" gives ${h}`);
        assert.equal(q.answer, h.toFixed(1), `answer to 1 d.p.: "${q.clue}"`);
    } else {
        const H = nums(/\$(\d+)\$ m (?:building|tower)/);
        assert.ok(H !== null, `building height in clue: "${q.clue}"`);
        const dist = Math.round((H - e) / Math.tan(th * RAD));
        assert.equal(Number(q.answer), dist, `(H − e) / tan θ: "${q.clue}"`);
    }
}

// Alg-negative: the clue expression, read by evalLatex, equals the answer (positive indices).
function verifyAlg(q) {
    if (q.clue.includes('\n(A)')) {
        // multiple choice: the lettered option equal to the stem expression is the answer
        const sp = spans(q.clue)[0];
        const opts = [...q.clue.matchAll(/\(([A-D])\) \$([^$]*)\$/g)].map(m => ({ letter: m[1], tex: m[2] }));
        assert.equal(opts.length, 4, 'four options');
        const right = opts.find(o => o.letter === q.answer);
        assert.ok(right, `answer letter present: "${q.clue}"`);
        const wrong = opts.filter(o => o !== right);
        const differs = new Map(wrong.map(o => [o.letter, false]));
        for (const env of ENVS) {
            const target = evalLatex(sp, env);
            assert.ok(near(evalLatex(right.tex, env), target, 1e-9 * Math.max(1, Math.abs(target))),
                `correct option equals the expression: "${q.clue}"`);
            for (const o of wrong) {
                if (!near(evalLatex(o.tex, env), target, 1e-9 * Math.max(1, Math.abs(target)))) differs.set(o.letter, true);
            }
        }
        // a distractor may coincide with the answer at one test point, never at all of them
        for (const [letter, ok] of differs) assert.ok(ok, `distractor ${letter} differs from the answer: "${q.clue}"`);
        return;
    }
    const expr = spans(q.clue).find(s => !s.includes('='));
    const fixed = spans(q.clue).filter(s => /^[a-z] = -?\d+$/.test(s)).map(s => s.match(/^([a-z]) = (-?\d+)$/));
    if (fixed.length) {
        const env = Object.fromEntries(fixed.map(m => [m[1], Number(m[2])]));
        const want = evalLatex(expr, env);
        assert.ok(near(evalPlain(q.answer, {}), want, 1e-9 * Math.max(1, Math.abs(want))), `evaluate: "${q.clue}" → "${q.answer}"`);
        return;
    }
    assert.ok(!/\^-/.test(q.answer), `answer has positive indices only: "${q.answer}"`);
    for (const env of ENVS) {
        const want = evalLatex(expr, env);
        const got = evalPlain(q.answer, env);
        assert.ok(near(got, want, 1e-9 * Math.max(1, Math.abs(want))), `"${q.clue}" → "${q.answer}" at ${JSON.stringify(env)}`);
    }
}

function verifyRates(q, diff) {
    const d = q.diagram;
    if (diff === 'Easy') {
        assert.equal(d.type, 'distance-time');
        const pts = d.pts;
        const legs = pts.slice(0, -1).map((p, i) => {
            const n = pts[i + 1];
            return { t0: p[0], t1: n[0], speed: (n[1] - p[1]) / (n[0] - p[0]) };
        });
        const stop = /stationary|stop|not moving|horizontal/.test(q.clue);
        if (stop) {
            const still = legs.filter(l => l.speed === 0 && l.t1 > l.t0);
            assert.equal(still.length, 1, 'exactly one stationary section');
            assert.equal(q.answer, `${still[0].t0} h to ${still[0].t1} h`, `stationary interval: "${q.clue}"`);
        } else {
            const top = Math.max(...legs.map(l => l.speed));
            const fast = legs.filter(l => l.speed === top);
            assert.equal(fast.length, 1, 'exactly one fastest section');
            assert.equal(q.answer, `${fast[0].t0} h to ${fast[0].t1} h`, `fastest interval: "${q.clue}"`);
        }
        return;
    }
    if (diff === 'Medium') {
        assert.equal(d.type, 'table');
        const rows = d.rows;
        const clueNums = [...stripRounding(q.clue).matchAll(/\d+/g)].map(m => Number(m[0]));
        const hits = [];
        for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) {
            if (j - i > 2) continue;
            const [ta, Va] = rows[i], [tb, Vb] = rows[j];
            if (!clueNums.includes(ta) || !clueNums.includes(tb)) continue;
            if (((Vb - Va) / (tb - ta)).toFixed(1) === q.answer) hits.push([i, j]);
        }
        assert.ok(hits.length >= 1, `a table interval named in the clue gives the answer: "${q.clue}" → ${q.answer}`);
        assert.match(q.answer, /^\d+\.\d$/, '1 d.p. answer');
        return;
    }
    // Hard: container (multiple choice) or tangent (instantaneous speed)
    if (q.clue.includes('\n(A)')) {
        const opts = [...q.clue.matchAll(/\(([A-D])\) (.*)$/gm)].map(m => ({ letter: m[1], text: m[2].trim() }));
        assert.equal(opts.length, 4);
        const cats = (t) => (/straight line/.test(t) ? 'straight' : /steeper/.test(t) ? 'steep' : /flatter/.test(t) ? 'flat' : /horizontal/.test(t) ? 'none' : null);
        assert.deepEqual(opts.map(o => cats(o.text)).sort(), ['flat', 'none', 'steep', 'straight'], 'four distinct categories');
        const cat = (() => {
            if (/same width/.test(q.clue)) return 'straight';
            const w = q.clue.match(/is \$(\d+)\$ cm wide at the bottom and \$(\d+)\$ cm wide at the top/);
            if (w) return Number(w[1]) > Number(w[2]) ? 'steep' : 'flat';
            throw new Error(`container shape in clue: "${q.clue}"`);
        })();
        const right = opts.find(o => o.letter === q.answer);
        assert.equal(cats(right.text), cat, `container description: "${q.clue}"`);
        return;
    }
    const pts = [...q.clue.matchAll(/\((\d+), (\d+)\)/g)].map(m => [Number(m[1]), Number(m[2])]);
    assert.equal(pts.length, 2, 'two tangent points');
    const [[x1, y1], [x2, y2]] = pts;
    const slope = (y2 - y1) / (x2 - x1);
    assert.equal(q.answer, String(slope), `tangent gradient: "${q.clue}"`);
}

const VERIFY = {
    'Linear Relationships/graph-gradient-intercept': verifyLinear,
    'Trigonometry/elevation-depression': verifyTrig,
    'Algebraic Indices/alg-negative-evaluate': (q) => verifyAlg(q),
    'Variation & Rates of Change/rate-graphs': verifyRates,
};

// ---- exclusive fns: called directly over many seeds -----------------------------------
for (const [topic, ops] of Object.entries(EXAM_OPS)) {
    for (const [key, entry] of Object.entries(ops)) {
        const id = `${topic}/${key}`;
        test(`${id} is exclusive`, () => assert.equal(entry.exclusive, true));
        for (const diff of DIFFS) {
            test(`${id} / ${diff}: every answer recomputes from its clue and diagram`, () => {
                let produced = 0;
                for (let seed = 1; seed <= SEEDS; seed++) {
                    const q = entry.fn(mulberry32(seed), diff, { stage: 'Stage 5' });
                    assert.ok(q, `${id}/${diff} produces a question for seed ${seed}`);
                    produced++;
                    assert.ok(q.worked && q.worked.length > 0, `${id}/${diff}: worked line present`);
                    assert.ok(!/NaN|undefined|Infinity/.test(`${q.clue}${q.answer}`), `${id}/${diff}: no bad values: "${q.clue}"`);
                    VERIFY[id](q, diff);
                }
                assert.equal(produced, SEEDS);
            });
        }
    }
}

// ---- through the generator: the key is reachable and its questions verify --------------
for (const [topic, key] of [
    ['Linear Relationships', 'graph-gradient-intercept'],
    ['Trigonometry', 'elevation-depression'],
    ['Algebraic Indices', 'alg-negative-evaluate'],
    ['Variation & Rates of Change', 'rate-graphs'],
]) {
    for (const diff of DIFFS) {
        test(`${topic} / ${key} / ${diff}: generated worksheet questions verify`, () => {
            let total = 0;
            for (let seed = 101; seed <= 120; seed++) {
                const qs = generateMathsQuestions({
                    subTopic: topic, subOpsFilter: { [topic]: [key] }, difficulty: diff,
                    count: 6, seed, stage: 'Stage 5', includePath: true,
                });
                for (const q of qs) {
                    VERIFY[`${topic}/${key}`](q, diff);
                    total++;
                }
            }
            assert.ok(total >= 60, `${topic}/${key}/${diff}: only ${total} questions verified`);
        });
    }
}
