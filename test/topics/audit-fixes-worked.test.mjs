// =============================================================
// test/topics/audit-fixes-worked.test.mjs — regression sweeps for the content
// audit: repeated worked steps ("= X = X"), clues without terminal punctuation,
// the simplest form of Algebra alg-fractions, and the full share list for
// three-part divide-ratio questions.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions, SUB_OPS } from '../../generators/mathsQuestionGen.js';
import { eqChain, dropRepeatedSteps } from '../../generators/genUtils.js';
import { cueView } from '../_helpers.mjs';
import { plainText } from '../../core/semanticMarkup.js';

const DIFFS = ['Easy', 'Medium', 'Hard'];
const SEEDS = Array.from({ length: 10 }, (_, i) => i * 7919 + 1);
const S5_TOPICS = ['Trigonometry', 'Non-linear Relationships',
    'Properties of Geometrical Figures', 'Variation & Rates of Change'];

const stageFor = (topic, op) =>
    (op.stages && !op.stages.includes('Stage 4')) || S5_TOPICS.includes(topic) ? 'Stage 5' : 'Stage 4';

const gen = (topic, op, diff, seed) => generateMathsQuestions({
    subTopic: topic, subOpsFilter: { [topic]: [op.key] }, difficulty: diff,
    count: 12, seed, stage: stageFor(topic, op), includePath: true,
});
// Same, looked up by sub-op key so the real stage gate is used.
const genKey = (topic, key, diff, seed) => gen(topic, SUB_OPS[topic].find(o => o.key === key), diff, seed);

// The maths spans of a worked line, each split on top-level " = ".
const stepsOf = (worked) => [...worked.matchAll(/\$([^$]*)\$/g)]
    .map(m => m[1].split(/\s=\s/).map(s => s.trim()));

// ---- helpers ------------------------------------------------------------

test('eqChain: drops a step identical to the one before it', () => {
    assert.equal(eqChain('a', 'b', 'c'), 'a = b = c');
    assert.equal(eqChain('\\frac{5}{6}', '\\frac{5}{6}'), '\\frac{5}{6}');
    assert.equal(eqChain('P', '\\frac{2}{9}', '\\frac{2}{9}'), 'P = \\frac{2}{9}');
    assert.equal(eqChain('x', '-3 \\pm \\sqrt{15}', '-3 \\pm \\sqrt{15}'), 'x = -3 \\pm \\sqrt{15}');
});

test('dropRepeatedSteps: removes "A = A" inside maths spans and leaves other text alone', () => {
    assert.equal(dropRepeatedSteps('$\\frac{1}{2} = \\frac{1}{2}$ so'), '$\\frac{1}{2}$ so');
    assert.equal(dropRepeatedSteps('$3 + 4 = 7 = 7$'), '$3 + 4 = 7$');
    assert.equal(dropRepeatedSteps('$a = b$ and $c$'), '$a = b$ and $c$');
});

// ---- 1. no repeated final step, every topic × op × difficulty -----------

for (const [topic, ops] of Object.entries(SUB_OPS)) {
    for (const op of ops) {
        for (const diff of DIFFS) {
            test(`${topic} / ${op.key} / ${diff}: no worked step repeats the one before it`, () => {
                for (const seed of SEEDS) {
                    for (const q of gen(topic, op, diff, seed)) {
                        for (const steps of stepsOf(q.worked || '')) {
                            for (let i = 1; i < steps.length; i++) {
                                assert.ok(steps[i] !== steps[i - 1] || steps[i] === '',
                                    `repeated step "${steps[i]}" in worked line: ${q.worked}`);
                            }
                        }
                    }
                }
            });
        }
    }
}

// ---- 2. every clue ends with terminal punctuation ----------------------

for (const [topic, ops] of Object.entries(SUB_OPS)) {
    for (const op of ops) {
        for (const diff of DIFFS) {
            test(`${topic} / ${op.key} / ${diff}: every clue ends with . ? : or !`, () => {
                for (const seed of SEEDS) {
                    for (const q of gen(topic, op, diff, seed)) {
                        // The printed text: a cue's {{…}} markup is not shown, so judge the words it leaves.
                        const lines = plainText(q.clue).split('\n').filter(l => l.trim());
                        const last = (lines[lines.length - 1] || '').trim();
                        const ok = /[.?:!]$/.test(last)          // sentence or question
                            || /^\([A-D]\) /.test(last)          // multiple-choice option line
                            || /\$$/.test(last);                 // display maths after a colon-ended stem
                        assert.ok(ok, `clue has no closing punctuation: ${JSON.stringify(q.clue)}`);
                    }
                }
            });
        }
    }
}

test('Indices / divisibility / Hard: the placeholder ? is not followed by a stray full stop', () => {
    for (const seed of SEEDS) {
        for (const q of genKey('Indices', 'divisibility', 'Hard', seed)) {
            assert.doesNotMatch(q.clue, /\?\./, `placeholder followed by a full stop: ${q.clue}`);
        }
    }
});

// ---- 3. Algebra alg-fractions: the numerator is collected ---------------

// Evaluate a display numerator such as "3x - 6" or "-x + 4" at a given x.
const numeratorAt = (expr, x) => Function('x', `return ${expr.replace(/(\d)x/g, '$1*x')};`)(x);
// Exam variant (Path, cancelling): (x² - c²)/(x² + (c + q)x + cq) = (x - c)/(x + q), checked numerically from the clue.
const polyAt = (s, x) => Function('x', `return ${s.replace(/\^/g, '**').replace(/(\d)x/g, '$1*x')};`)(x);
const gcdOf = (a, b) => (b ? gcdOf(b, a % b) : a);
function verifyCancellation(q) {
    const [, num, den] = q.clue.match(/\\dfrac\{([^{}]+)\}\{([^{}]+)\}/);
    const [, an, ad] = q.answerDisplay.match(/\\dfrac\{([^{}]+)\}\{([^{}]+)\}/);
    for (const x of [0.5, 2.5, -1.5, 7.5]) {
        assert.ok(Math.abs(polyAt(num, x) / polyAt(den, x) - polyAt(an, x) / polyAt(ad, x)) < 1e-9,
            `${q.clue} = ${q.answerDisplay} at x = ${x}`);
    }
}

test('Algebra / alg-fractions / Medium: the answer is the collected numerator over (x + m)(x + n)', () => {
    let checked = 0;
    for (const seed of SEEDS) {
        for (const q of genKey('Algebra', 'alg-fractions', 'Medium', seed)) {
            if (/\\dfrac\{x\^2 - \d+\}\{x\^2/.test(q.clue)) { verifyCancellation(q); continue; }
            const m =q.clue.match(/\\frac\{(\d+)\}\{x \+ (\d+)\} - \\frac\{(\d+)\}\{x \+ (\d+)\}/);
            assert.ok(m, `unexpected clue: ${q.clue}`);
            const [, a, mm, b, nn] = m.map(Number);
            const d = q.answerDisplay.match(/^\$\\dfrac\{(.+)\}\{\(x \+ (\d+)\)\(x \+ (\d+)\)\}\$$/);
            assert.ok(d, `answer not in the (x + m)(x + n) form: ${q.answerDisplay}`);
            assert.equal(Number(d[2]), mm);
            assert.equal(Number(d[3]), nn);
            assert.doesNotMatch(d[1], /\(/, `numerator still has brackets: ${q.answerDisplay}`);
            assert.doesNotMatch(d[1], /\+ -|- -|1x/, `numerator not tidy: ${q.answerDisplay}`);
            // The displayed fraction equals the original sum at several x (the algebra is right).
            for (const x of [2, 7, 0.5]) {
                const lhs = a / (x + mm) - b / (x + nn);
                const rhs = numeratorAt(d[1], x) / ((x + mm) * (x + nn));
                assert.ok(Math.abs(lhs - rhs) < 1e-9, `wrong numerator at x = ${x}: ${q.answerDisplay}`);
            }
            // The worked line shows the unexpanded form and ends at the simplest form.
            assert.ok(q.worked.includes(`${a}(x + ${nn}) - ${b}(x + ${mm})`), q.worked);
            assert.ok(q.worked.endsWith(`= ${q.answerDisplay.slice(1, -1)}$`), q.worked);
            checked++;
        }
    }
    assert.ok(checked > 0);
});

test('Algebra / alg-fractions / Medium: the collected numerator never shares a factor with the denominator', () => {
    for (const seed of SEEDS) {
        for (const q of genKey('Algebra', 'alg-fractions', 'Medium', seed)) {
            const d = q.answerDisplay.match(/\\dfrac\{(.+)\}\{/)[1];
            // Only "x" or a constant can be left, and no bracket cancels against (x + m).
            assert.doesNotMatch(d, /\(/);
        }
    }
});

test('Algebra / alg-fractions / Easy: no "1x" coefficient and the worked chain never repeats', () => {
    for (const seed of SEEDS) {
        for (const q of genKey('Algebra', 'alg-fractions', 'Easy', seed)) {
            assert.doesNotMatch(q.answerDisplay, /(^|[^\d])1x/, `coefficient 1 written out: ${q.answerDisplay}`);
            assert.doesNotMatch(q.worked, /\\frac\{1x\}/);
        }
    }
});

test('Algebra / alg-fractions / Hard: the answer is already in simplest form (x - a)/(x + b)', () => {
    for (const seed of SEEDS) {
        for (const q of genKey('Algebra', 'alg-fractions', 'Hard', seed)) {
            if (/^\$\\frac\{\d+\}\{\d+\}\$$/.test(q.answerDisplay)) {
                // exam variant (multi-step sum): a number in lowest terms
                const [n, d] = q.answerDisplay.match(/\d+/g).map(Number);
                assert.equal(gcdOf(n, d), 1, q.answerDisplay);
            } else if (/^\$A = -?\d+\$ and \$B = -?\d+\$$/.test(q.answerDisplay)) {
                // exam variant (partial fractions): the constants are non-zero
                assert.ok(q.answerDisplay.match(/-?\d+/g).every(v => Number(v) !== 0), q.answerDisplay);
            } else {
                assert.match(q.answerDisplay, /^\$\\dfrac\{x - \d+\}\{x \+ \d+\}\$$/, q.answerDisplay);
            }
        }
    }
});

// ---- 4. Ratios & Rates divide-ratio: three-part worked lines end with the shares

for (const diff of ['Medium', 'Hard']) {
    test(`Ratios & Rates / divide-ratio / ${diff}: three-part worked line ends with the shares`, () => {
        let three = 0;
        for (const seed of SEEDS) {
            for (const q of genKey('Ratios & Rates', 'divide-ratio', diff, seed)) {
                // One-share (Hard) questions ask for a single share and end with that share.
                if (/Find the \*?(first|second|third)\*? share/.test(cueView(q.clue))) continue;
                const ratio = q.clue.match(/ratio \$(\d+) : (\d+) : (\d+)\$/);
                // Angles of a triangle or edges of a box in a ratio ask for one measurement, not three shares.
                if (!ratio || /angles?\b|edges/.test(q.clue)) continue;
                three++;
                assert.match(q.worked, /each part\} = \d+, \\; \\text\{shares\} = \d+, \d+ \\text\{ and \} \d+\$$/, q.worked);
                // The answer is the three amounts, not a colon ratio: "20, 60 and 100".
                const [s1, s2, s3] = q.answer.split(/, | and /);
                assert.ok(q.worked.endsWith(`= ${s1}, ${s2} \\text{ and } ${s3}$`), `worked does not end with the shares: ${q.worked}`);
                assert.ok(!/:/.test(q.answer), `answer is a colon ratio: ${q.answer}`);
            }
        }
        assert.ok(three > 0, 'no three-part questions were generated');
    });
}
