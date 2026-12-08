// =============================================================
// test/topics/exam-nonlinear.test.mjs — verifies the exam-style Non-linear
// Relationships variants in generators/exam/nonlinear.js (MA5-NLI-C-01):
// table-equation, growth-decay and match-graph. Every answer is recomputed
// from the clue text or the diagram data; the generator's answer is never
// trusted. Also checks the worksheet rules: clue-shape variety and distinct
// maths per difficulty.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAM_OPS } from '../../generators/exam/nonlinear.js';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { mulberry32 } from '../../generators/genUtils.js';

const DIFFS = ['Easy', 'Medium', 'Hard'];
const SEEDS = 60;
const TOPIC = 'Non-linear Relationships';
const OP = EXAM_OPS[TOPIC];

// ---- parsing helpers -----------------------------------------------------------
// Convert the LaTeX these generators write (x^2, (x - 2)^2, 2^x, \times) to a JS function of x.
function toJs(tex) {
    let s = tex.replace(/\\times|×/g, '*').replace(/\s+/g, '');
    s = s.replace(/(\([^()]*\)|x)\^(\d)/g, 'Math.pow($1,$2)');
    s = s.replace(/(\d+)\^x/g, 'Math.pow($1,x)');
    s = s.replace(/(\d|\))(?=[x(M])/g, '$1*');
    return s;
}
function evalTex(tex, x) {
    const v = new Function('x', `return (${toJs(tex)});`)(x);
    assert.ok(Number.isFinite(v), `finite value for "${tex}" at x=${x}`);
    return v;
}
const eqFromClue = (clue) => {
    const m = [...clue.matchAll(/\$y = ([^$]+)\$/g)].map((x) => x[1]);
    return m.find((s) => /x/.test(s));
};
const nums = (s) => [...String(s).matchAll(/-?\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;
const money = (v) => Number(v).toFixed(2);
const pair = (a, b) => `${a}|${b}`;

// Multiple choice: four distinct options, the answer letter marks the right one.
function mcOptions(q) {
    const lines = q.clue.split('\n');
    assert.equal(lines.length, 5, `MC has a stem and four option lines: "${q.clue}"`);
    const opts = lines.slice(1).map((l) => {
        const m = l.match(/^\(([A-D])\) (.*)$/);
        assert.ok(m, `option line well-formed: "${l}"`);
        return { letter: m[1], text: m[2] };
    });
    assert.equal(new Set(opts.map((o) => o.text)).size, 4, `MC options distinct: "${q.clue}"`);
    const correct = opts.find((o) => o.letter === q.answer);
    assert.ok(correct, `answer letter ${q.answer} present: "${q.clue}"`);
    assert.ok(q.answerDisplay.startsWith(`(${q.answer}) `), `answerDisplay matches letter`);
    return { opts, correct };
}

// Generate one question per seed directly from the exam fn (exclusive: must always succeed).
function sample(key, diff, seeds = SEEDS) {
    const out = [];
    for (let s = 1; s <= seeds; s++) {
        const q = OP[key].fn(mulberry32(s * 7919), diff);
        assert.ok(q, `${key}/${diff} seed ${s} produced a question`);
        out.push(q);
    }
    return out;
}

// ---- table-equation -------------------------------------------------------------
test('table-equation: values in the table and the answer match the equation in the clue', () => {
    for (const q of sample('table-equation', 'Easy')) {
        const eq = eqFromClue(q.clue);
        const t = q.diagram;
        assert.equal(t.type, 'table');
        const xs = t.head.slice(1).map(Number);
        const cells = t.rows[0].slice(1);
        const blanks = cells.map((c, i) => (c && c.q ? i : -1)).filter((i) => i >= 0);
        assert.ok(blanks.length === 1 || blanks.length === 2, `one or two blanks: ${blanks.length}`);
        for (let i = 0; i < cells.length; i++) {
            const expect = evalTex(eq, xs[i]);
            if (!blanks.includes(i)) assert.ok(near(Number(cells[i]), expect), `known cell x=${xs[i]} matches "${eq}"`);
        }
        const answers = q.answer.split(', ').map(Number);
        assert.equal(answers.length, blanks.length);
        blanks.forEach((i, k) => assert.ok(near(answers[k], evalTex(eq, xs[i])), `missing y at x=${xs[i]} is ${answers[k]} for "${eq}"`));
    }
});

test('table-equation Medium: the written equation reproduces every value in the table', () => {
    for (const q of sample('table-equation', 'Medium')) {
        const t = q.diagram;
        const xs = t.head.slice(1).map(Number);
        const ys = t.rows[0].slice(1).map(Number);
        const eq = q.answer;
        assert.ok(!/\?/.test(q.clue), 'Medium table is complete');
        for (let i = 0; i < xs.length; i++) assert.ok(near(evalTex(eq, xs[i]), ys[i]), `"${eq}" gives ${ys[i]} at x=${xs[i]}`);
        // The rule must be the quadratic or exponential form the Medium spec names.
        assert.ok(/\^2/.test(eq) || /\^x/.test(eq), `quadratic or exponential form: "${eq}"`);
    }
});

test('table-equation Hard (classify): the type named in the answer is the one the table shows', () => {
    let classified = 0;
    for (const q of sample('table-equation', 'Hard')) {
        if (!/linear|quadratic|exponential/i.test(q.answer)) continue; // solve-for-x kind handled below
        classified++;
        const [type, eq] = q.answer.split('; ');
        const ys = q.diagram.rows[0].slice(1).map(Number);
        const xs = q.diagram.head.slice(1).map(Number);
        const d1 = ys.slice(1).map((y, i) => y - ys[i]);
        const d2 = d1.slice(1).map((y, i) => y - d1[i]);
        const ratios = ys.slice(1).map((y, i) => y / ys[i]);
        const constant = (arr) => arr.every((v) => near(v, arr[0], 1e-9));
        const actual = constant(d1) ? 'linear' : constant(d2) ? 'quadratic' : constant(ratios) ? 'exponential' : 'none';
        assert.equal(type, actual, `table shows ${actual}, answer says ${type}`);
        for (let i = 0; i < xs.length; i++) assert.ok(near(evalTex(eq, xs[i]), ys[i]), `"${eq}" reproduces y=${ys[i]} at x=${xs[i]}`);
    }
    assert.ok(classified > 0, 'classify kind sampled');
});

test('table-equation Hard (solve for x): the x values give the stated y', () => {
    let solved = 0;
    for (const q of sample('table-equation', 'Hard')) {
        if (q.diagram) continue;
        solved++;
        const list = [...q.clue.matchAll(/\$y = ([^$]+)\$/g)].map((m) => m[1]);
        const eq = list.find((s) => /x/.test(s));
        const T = Number(list.find((s) => !/x/.test(s)));
        assert.ok(Number.isFinite(T), `target y parsed from "${q.clue}"`);
        const roots = [];
        for (let x = -30; x <= 30; x++) if (near(evalTex(eq, x), T)) roots.push(x);
        const claimed = nums(q.answer).sort((a, b) => a - b);
        assert.deepEqual(roots, claimed, `roots of "${eq} = ${T}" are ${roots}`);
        assert.equal(q.answerDisplay, `$x = \\pm ${Math.abs(claimed[1])}$`);
    }
    assert.ok(solved > 0, 'solve kind sampled');
});

test('table-equation: every difficulty has varied clue shapes and distinct questions', () => {
    for (const diff of DIFFS) {
        const shapes = new Set();
        const keys = new Set();
        for (let s = 1; s <= 240; s++) {
            const q = OP['table-equation'].fn(mulberry32(s * 104729), diff);
            shapes.add(q.clue.replace(/-?\d+(\.\d+)?/g, '#'));
            keys.add(pair(q.clue, q.answer));
        }
        assert.ok(shapes.size >= 6, `${diff}: ${shapes.size} clue shapes`);
        assert.ok(keys.size >= 12, `${diff}: ${keys.size} distinct questions`);
    }
});

// ---- growth-decay ----------------------------------------------------------------
test('growth-decay Easy: evaluating the model at whole t gives the stated value', () => {
    for (const q of sample('growth-decay', 'Easy')) {
        const m = q.clue.match(/= (\d+) \\times (\d*\.?\d+)\^t\$/);
        const t = Number(q.clue.match(/\$t = (\d+)\$/)[1]);
        assert.ok(m, `model parsed: "${q.clue}"`);
        const v = Number(m[1]) * Number(m[2]) ** t;
        assert.ok(near(Number(q.answer), v), `"${q.clue}" → ${v}, answer ${q.answer}`);
    }
});

test('growth-decay Medium (write): the equation has the stated start and percentage, in the stated direction', () => {
    let written = 0;
    for (const q of sample('growth-decay', 'Medium')) {
        if (!/^[A-Z] = /.test(q.answer)) continue;
        written++;
        const start = Number(q.clue.match(/(\d+)/)[1]);
        const p = Number(q.clue.match(/(\d+)%/)[1]);
        const decay = /loses|die|evaporation/.test(q.clue);
        const f = ((decay ? 100 - p : 100 + p) / 100).toFixed(2);
        const m = q.answer.match(/^[A-Z] = (\d+) × ([\d.]+)\^t$/);
        assert.ok(m, `answer form: "${q.answer}"`);
        assert.equal(Number(m[1]), start, `start in "${q.answer}"`);
        assert.equal(m[2], f, `factor for "${q.clue}"`);
    }
    assert.ok(written > 0, 'write kind sampled');
});

test('growth-decay Medium (evaluate): nearest whole number and 2 d.p. money are recomputed', () => {
    let pop = 0, money2 = 0;
    for (const q of sample('growth-decay', 'Medium')) {
        if (/^[A-Z] = /.test(q.answer)) continue;
        const pm = q.clue.match(/population of (\d+) grows by (\d+)% each year\. .*after (\d+) years/);
        if (pm) {
            pop++;
            const raw = Number(pm[1]) * (1 + Number(pm[2]) / 100) ** Number(pm[3]);
            assert.ok(Math.abs(Number(q.answer) - raw) <= 0.5 + 1e-9, `nearest whole for "${q.clue}"`);
            assert.ok(/^\d+$/.test(q.answer));
            continue;
        }
        const mm = q.clue.match(/is bought for \\\$(\d+) and depreciates by (\d+)% each year\. .*after (\d+) years/);
        assert.ok(mm, `recognised clue: "${q.clue}"`);
        money2++;
        const v = Number(mm[1]) * (1 - Number(mm[2]) / 100) ** Number(mm[3]);
        assert.equal(q.answer, money(v), `money for "${q.clue}"`);
        assert.equal(q.answerDisplay, `$${money(v)}`);
    }
    assert.ok(pop > 0 && money2 > 0, 'both evaluate kinds sampled');
});

test('growth-decay Hard: first whole year over a threshold, rate from base, comparison and first-below value', () => {
    const kinds = { exceed: 0, rate: 0, compare: 0, below: 0 };
    for (const q of sample('growth-decay', 'Hard')) {
        const model = q.clue.match(/= (\d+) \\times ([\d.]+)\^t\$/);
        if (/first exceed|go above/.test(q.clue)) {
            kinds.exceed++;
            const T = Number(q.clue.match(/(?:exceed|above) (\d+)\?/)[1]);
            const a = Number(model[1]), f = Number(model[2]);
            let t = 0;
            while (a * f ** t <= T) t++;
            assert.equal(q.answer, String(t), `first whole year for "${q.clue}"`);
        } else if (/increasing or decreasing|growing or shrinking/.test(q.clue)) {
            kinds.rate++;
            const f = Number(model[2]);
            const dir = f > 1 ? 'increasing' : 'decreasing';
            const pct = Math.round(Math.abs(f - 1) * 100);
            assert.equal(q.answer, `${dir}, ${pct}%`, `rate for base ${f}`);
        } else if (/Plant A/.test(q.clue) || /Two plants/.test(q.clue)) {
            kinds.compare++;
            let hA, pA, hB, pB;
            if (/Two plants/.test(q.clue)) {
                const r = q.clue.match(/start at (\d+) cm and (\d+) cm\. .*?Plant A grows by (\d+)% per year and Plant B by (\d+)%/);
                [hA, hB, pA, pB] = r.slice(1).map(Number);
            } else {
                const r = q.clue.match(/Plant A is (\d+) cm tall and grows by (\d+)% .*?Plant B is (\d+) cm tall and grows by (\d+)%/);
                [hA, pA, hB, pB] = r.slice(1).map(Number);
            }
            let t = 0;
            while (!(hA * (1 + pA / 100) ** t > hB * (1 + pB / 100) ** t)) t++;
            assert.equal(q.answer, String(t), `comparison for "${q.clue}"`);
        } else {
            kinds.below++;
            const a = Number(q.clue.match(/(?:costs|valued at) \\\$(\d+)/)[1]);
            const p = Number(q.clue.match(/(?:loses|depreciates by) (\d+)%/)[1]);
            const T = Number(q.clue.match(/(?:less than|below) \\\$(\d+)/)[1]);
            const f = (100 - p) / 100;
            let t = 1;
            while (a * f ** t >= T) t++;
            assert.equal(q.answer, money(a * f ** t), `first value below ${T} for "${q.clue}"`);
            assert.match(q.answer, /^\d+\.\d{2}$/);
        }
    }
    for (const [k, n] of Object.entries(kinds)) assert.ok(n > 0, `Hard ${k} kind sampled`);
});

test('growth-decay: every difficulty has varied clue shapes and distinct questions', () => {
    for (const diff of DIFFS) {
        const shapes = new Set();
        const keys = new Set();
        for (let s = 1; s <= 240; s++) {
            const q = OP['growth-decay'].fn(mulberry32(s * 104729), diff);
            shapes.add(q.clue.replace(/-?\d+(\.\d+)?/g, '#'));
            keys.add(pair(q.clue, q.answer));
        }
        assert.ok(shapes.size >= 6, `${diff}: ${shapes.size} clue shapes`);
        assert.ok(keys.size >= 12, `${diff}: ${keys.size} distinct questions`);
    }
});

// ---- match-graph ------------------------------------------------------------------
test('match-graph Easy: the correct option is the only equation that matches the parabola diagram', () => {
    for (const q of sample('match-graph', 'Easy')) {
        const d = q.diagram;
        assert.equal(d.type, 'parabola');
        assert.ok(d.essential, 'diagram is essential');
        const { opts, correct } = mcOptions(q);
        const matches = opts.filter((o) => {
            const tex = o.text.replace(/^\$|\$$/g, '').replace(/^y = /, '');
            return [-2, -1, 0, 1, 2].every((x) => near(evalTex(tex, x), d.a * x * x + d.k));
        });
        assert.equal(matches.length, 1, `exactly one option matches: "${q.clue}"`);
        assert.equal(matches[0].letter, correct.letter, 'the answer letter is the matching option');
    }
});

test('match-graph Medium: y-intercept, concavity and turning point are recomputed from the equation and diagram', () => {
    const kinds = { intercept: 0, concave: 0, turning: 0 };
    for (const q of sample('match-graph', 'Medium')) {
        const d = q.diagram;
        assert.equal(d.type, 'parabola');
        const eq = eqFromClue(q.clue);
        if (/intercept/.test(q.clue)) {
            kinds.intercept++;
            assert.ok(near(Number(q.answer), evalTex(eq, 0)), `intercept of "${eq}"`);
            assert.equal(d.k, Number(q.answer), 'diagram vertex sits at the intercept');
        } else if (/concave/.test(q.clue)) {
            kinds.concave++;
            const a = evalTex(eq, 1) - evalTex(eq, 0);
            assert.equal(q.answer, a > 0 ? 'concave up' : 'concave down', `concavity of "${eq}"`);
            assert.equal(Math.sign(d.a), Math.sign(a), 'diagram opens the same way');
        } else {
            kinds.turning++;
            const m = eq.match(/\(x ([+-]) (\d+)\)/);
            const h = m ? (m[1] === '-' ? 1 : -1) * Number(m[2]) : 0;
            const k = evalTex(eq, h);
            assert.equal(q.answer, `${h === 0 ? 'yes' : 'no'}, (${h}, ${k})`, `turning point of "${eq}"`);
            assert.equal(d.h, h, 'diagram h');
            assert.equal(d.k, k, 'diagram k');
        }
    }
    for (const [k, n] of Object.entries(kinds)) assert.ok(n > 0, `Medium ${k} kind sampled`);
});

test('match-graph Hard: the transformation or base named in the answer is the one the stem gives', () => {
    const kinds = { shift: 0, reflect: 0, steep: 0, base: 0 };
    for (const q of sample('match-graph', 'Hard')) {
        const { correct } = mcOptions(q);
        const pick = correct.text;
        const unit = (n) => `${n} unit${n === 1 ? '' : 's'}`;
        let expect;
        let m;
        if ((m = q.clue.match(/\$y = x\^2 ([+-]) (\d+)\$/))) {
            kinds.shift++;
            const c = (m[1] === '-' ? -1 : 1) * Number(m[2]);
            expect = `moved ${unit(Math.abs(c))} ${c > 0 ? 'up' : 'down'}`;
            assert.equal(pick, expect, `vertical shift for "${q.clue}"`);
        } else if ((m = q.clue.match(/\$y = -x\^2 ([+-]) (\d+)\$/))) {
            kinds.reflect++;
            const c = (m[1] === '-' ? -1 : 1) * Number(m[2]);
            expect = `reflected in the $x$-axis and moved ${unit(Math.abs(c))} ${c > 0 ? 'up' : 'down'}`;
            assert.equal(pick, expect, `reflection for "${q.clue}"`);
        } else if ((m = q.clue.match(/\$y = (\\frac\{1\}\{(\d)\}|(\d))x\^2\$/))) {
            kinds.steep++;
            const narrow = m[3] !== undefined;
            expect = narrow ? 'narrower (steeper), opening up' : 'wider (less steep), opening up';
            assert.equal(pick, expect, `steepness for "${q.clue}"`);
        } else {
            kinds.base++;
            m = q.clue.match(/\$y = (?:\\left\(\\frac\{1\}\{(\d)\}\\right\)|(\d))\^x\$/);
            assert.ok(m, `base parsed: "${q.clue}"`);
            const grow = m[2] !== undefined;
            expect = `${grow ? 'increasing' : 'decreasing'}, passing through $(0, 1)$`;
            assert.equal(pick, expect, `base for "${q.clue}"`);
        }
        // The same statement must not also appear as a distractor.
        assert.equal(mcOptions(q).opts.filter((o) => o.text === expect).length, 1);
    }
    for (const [k, n] of Object.entries(kinds)) assert.ok(n > 0, `Hard ${k} kind sampled`);
});

test('match-graph: every difficulty has varied clue shapes and distinct questions', () => {
    for (const diff of DIFFS) {
        const shapes = new Set();
        const keys = new Set();
        for (let s = 1; s <= 240; s++) {
            const q = OP['match-graph'].fn(mulberry32(s * 104729), diff);
            shapes.add(q.clue.replace(/-?\d+(\.\d+)?/g, '#'));
            keys.add(pair(q.clue, q.answer));
        }
        assert.ok(shapes.size >= 6, `${diff}: ${shapes.size} clue shapes`);
        assert.ok(keys.size >= 12, `${diff}: ${keys.size} distinct questions`);
    }
});

// ---- through the worksheet dispatcher ---------------------------------------------
test('generateMathsQuestions fills a page with each new option at every difficulty', () => {
    for (const key of ['table-equation', 'growth-decay', 'match-graph']) {
        for (const diff of DIFFS) {
            for (let seed = 1; seed <= 12; seed++) {
                const qs = generateMathsQuestions({
                    subTopic: TOPIC, subOpsFilter: { [TOPIC]: [key] }, difficulty: diff,
                    count: 12, seed: seed * 15485863, stage: 'Stage 5', includePath: false,
                });
                assert.ok(qs.length >= 10, `${key}/${diff} seed ${seed}: ${qs.length} questions`);
                for (const q of qs) {
                    assert.ok(q.clue && q.answer !== undefined && q.worked, `${key}/${diff}: well-formed with worked line`);
                    assert.ok(!/\n/.test(q.worked), 'worked is one line');
                }
            }
        }
    }
});
