// =============================================================
// test/topics/exam-geometry.test.mjs — verifies the exam-style geometry variants
// in generators/exam/geometry.js (Properties of Geometrical Figures).
// Every numeric answer is recomputed from the clue text / diagram data, never
// trusted from the generator. Proofs are checked against a lookup table of
// which reason fits which step template.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAM_OPS } from '../../generators/exam/geometry.js';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { mulberry32 } from '../../generators/genUtils.js';

const TOPIC = 'Properties of Geometrical Figures';
const DIFFS = ['Easy', 'Medium', 'Hard'];
const SEEDS = 200;

// ---- parsing helpers -------------------------------------------------------------
// Plain degree values written "$40$°".
const degNums = (clue) => [...clue.matchAll(/\$(\d+)\$°/g)].map((m) => Number(m[1]));
// Bracketed algebraic angles "$(2x + 10)$°" → [{ p, c }] in clue order.
function algAngles(clue) {
    return [...clue.matchAll(/\$\(([^$)]*)\)\$°/g)].map((m) => {
        const t = m[1].trim();
        const mm = t.match(/^(\d*)x(?: ([+-]) (\d+))?$/);
        assert.ok(mm, `algebraic angle parses: "${t}" in "${clue}"`);
        const p = mm[1] === '' ? 1 : Number(mm[1]);
        const c = mm[2] ? (mm[2] === '+' ? 1 : -1) * Number(mm[3]) : 0;
        return { p, c };
    });
}
const SUM_TARGET = (clue) => (/quadrilateral/.test(clue) ? 360 : 180);
const near = (a, b) => Math.abs(a - b) < 1e-9;
const lines = (clue) => clue.split('\n');
const optionLines = (clue) => lines(clue).filter((l) => /^\([A-D]\) /.test(l));
const optionText = (clue) => optionLines(clue).map((l) => l.replace(/^\([A-D]\) /, ''));
// The correct option's text, checked against the letter in answerDisplay.
function correctOption(q) {
    const opts = optionLines(q.clue);
    assert.equal(opts.length, 4, `four options: "${q.clue}"`);
    assert.equal(new Set(optionText(q.clue)).size, 4, `options distinct: "${q.clue}"`);
    const hit = opts.find((l) => l.startsWith(`(${q.answer}) `));
    assert.ok(hit, `answer letter ${q.answer} is an option: "${q.clue}"`);
    assert.equal(q.answerDisplay, hit, `answerDisplay matches the option: "${q.answerDisplay}"`);
    return hit.replace(/^\([A-D]\) /, '');
}
// Proof steps are numbered lines ("3. ..."); the question line also says [ ? ] and is not a step.
const stepLine = (clue) => lines(clue).filter((l) => /^\d\. /.test(l) && l.includes('[ ? ]'));

// ---- per-op checkers: recompute the answer from the clue ---------------------------
const CHECK = {
    'angle-sums'(q, diff) {
        const c = q.clue;
        if (diff === 'Easy') {
            const [a, b] = degNums(c);
            assert.ok(a > 0 && b > 0, `angles positive: "${c}"`);
            const third = 180 - a - b;
            assert.ok(third > 0, `third angle positive: "${c}"`);
            assert.equal(Number(q.answer), third, `third angle recomputed: "${c}"`);
            if (q.diagram) {
                assert.equal(q.diagram.type, 'triangle-angles');
                assert.deepEqual([q.diagram.a1, q.diagram.a2], [a, b], `diagram angles match clue: "${c}"`);
                assert.equal(q.diagram.a1 + q.diagram.a2 + q.diagram.a3, 180, 'triangle sums to 180');
                assert.equal(q.diagram.a3, third);
            }
            return;
        }
        if (diff === 'Medium') {
            if (/quadrilateral/.test(c)) {
                const known = degNums(c);
                assert.equal(known.length, 3, `three known angles: "${c}"`);
                const w = 360 - known.reduce((s, v) => s + v, 0);
                assert.ok(w > 0 && known.every((v) => v > 0), `quadrilateral angles positive: "${c}"`);
                assert.equal(Number(q.answer), w, `fourth angle recomputed: "${c}"`);
                if (q.diagram) {
                    assert.equal(q.diagram.type, 'quad-angles');
                    const vals = q.diagram.angles.filter((v) => v !== '?');
                    assert.equal(vals.reduce((s, v) => s + v, 0) + w, 360, 'quadrilateral sums to 360');
                }
                return;
            }
            if (/right-angled/.test(c)) {
                const [a] = degNums(c);
                assert.equal(Number(q.answer), 90 - a, `right-angled third angle: "${c}"`);
                assert.ok(90 - a > 0 && a > 0);
                return;
            }
            if (/base angle of|One base angle of/.test(c)) {
                const [b] = degNums(c);
                assert.equal(Number(q.answer), 180 - 2 * b, `apex from base angle: "${c}"`);
                assert.ok(180 - 2 * b > 0);
                return;
            }
            if (/isosceles/.test(c) && /base angle/.test(c)) {
                const [p] = degNums(c);
                assert.equal(p % 2, 0, `apex angle even so base angles whole: "${c}"`);
                assert.equal(Number(q.answer), (180 - p) / 2, `base angle from apex: "${c}"`);
                return;
            }
            assert.fail(`unrecognised angle-sums Medium clue: "${c}"`);
        }
        // Hard: algebraic triangle or quadrilateral.
        const angs = algAngles(c);
        const target = SUM_TARGET(c);
        const sp = angs.reduce((s, a) => s + a.p, 0), cc = angs.reduce((s, a) => s + a.c, 0);
        const x = (target - cc) / sp;
        assert.ok(Number.isInteger(x), `x integer: "${c}"`);
        const vals = angs.map((a) => a.p * x + a.c);
        assert.ok(vals.every((v) => v > 0), `all angles positive at x=${x}: "${c}"`);
        assert.ok(near(vals.reduce((s, v) => s + v, 0), target), `angles sum to ${target}: "${c}"`);
        const want = /largest/.test(c) ? Math.max(...vals) : Math.min(...vals);
        const xs = q.answer.match(/x = (-?\d+)/);
        assert.ok(xs && Number(xs[1]) === x, `answer x recomputed: "${q.answer}" vs ${x}`);
        const last = q.answer.match(/\$(\d+)\$°$/);
        assert.ok(last && Number(last[1]) === want, `answer angle recomputed: "${q.answer}" vs ${want}`);
    },

    'exterior-angle'(q, diff) {
        const c = q.clue;
        if (diff === 'Easy') {
            const [a, b] = degNums(c);
            assert.ok(a > 0 && b > 0 && a + b < 180, `interior angles positive, exterior < 180: "${c}"`);
            assert.equal(Number(q.answer), a + b, `exterior = sum of opposites: "${c}"`);
            return;
        }
        if (diff === 'Medium') {
            const [E, p] = degNums(c);
            assert.ok(p > 0 && E - p > 0, `other interior angle positive: "${c}"`);
            assert.equal(Number(q.answer), E - p, `other interior angle recomputed: "${c}"`);
            return;
        }
        const angs = algAngles(c);
        if (angs.length === 3) {
            // Exterior = sum of the two opposite interior angles: solve for x.
            const [E, P, Q] = angs;
            const dd = E.p - P.p - Q.p, rhs = P.c + Q.c - E.c;
            assert.notEqual(dd, 0, `equation has a unique solution: "${c}"`);
            const x = rhs / dd;
            assert.ok(Number.isInteger(x), `x integer: "${c}"`);
            assert.ok(E.p * x + E.c < 180 && P.p * x + P.c > 0 && Q.p * x + Q.c > 0, `angles possible at x=${x}: "${c}"`);
            assert.equal(Number(q.answer), x, `x recomputed: "${c}" (${q.answer})`);
            return;
        }
        // Straight line (interior + exterior = 180), then exterior = sum of opposites.
        assert.equal(angs.length, 2, `two expressions in the two-step clue: "${c}"`);
        const [I, E] = angs;
        const [P] = degNums(c);
        const x = (180 - I.c - E.c) / (I.p + E.p);
        assert.ok(Number.isInteger(x), `straight-line x integer: "${c}"`);
        const ext = E.p * x + E.c;
        assert.ok(I.p * x + I.c > 0 && ext > P && P > 0, `angles possible: "${c}"`);
        assert.equal(Number(q.answer), ext - P, `angle at V1 recomputed: "${c}"`);
    },

    'angle-pairs'(q, diff) {
        const c = q.clue;
        const label = { corresponding: 'corresponding angles', alternate: 'alternate angles', 'co-interior': 'co-interior angles' };
        if (diff === 'Easy') {
            assert.ok(q.diagram && q.diagram.type === 'parallel-transversal' && q.diagram.essential === true, 'diagram essential');
            assert.ok(q.diagram.a > 0 && q.diagram.a < 180);
            assert.equal(correctOption(q), label[q.diagram.angleType], `pair named from the diagram: "${c}"`);
            assert.equal(optionText(c).length, 4);
            return;
        }
        if (diff === 'Medium') {
            assert.ok(q.diagram && q.diagram.type === 'parallel-transversal');
            const { a, angleType } = q.diagram;
            assert.deepEqual(degNums(c), [a], `diagram angle matches clue: "${c}"`);
            const v = angleType === 'co-interior' ? 180 - a : a;
            assert.ok(v > 0 && v < 180, `marked angle possible: ${v}`);
            assert.equal(Number(q.answer), v, `marked angle recomputed: "${c}"`);
            assert.ok(q.answerDisplay.includes(label[angleType]), `reason named: "${q.answerDisplay}"`);
            return;
        }
        const nums = degNums(c);
        if (!/Angle P/.test(c)) {
            // Decide from the angle sizes whether the lines are parallel.
            const [a, b] = nums;
            assert.equal(nums.length, 2, `two angle sizes: "${c}"`);
            const parallel = /co-interior/i.test(c) ? a + b === 180 : a === b;
            assert.equal(q.answer, parallel ? 'Yes' : 'No', `parallel decision recomputed: "${c}"`);
            assert.ok(q.answerDisplay.startsWith(parallel ? 'Yes' : 'No'), `display agrees: "${q.answerDisplay}"`);
            return;
        }
        // Two-step: alternate to the given angle, co-interior with it.
        assert.equal(nums.length, 1, `one given angle: "${c}"`);
        assert.equal(Number(q.answer), 180 - nums[0], `angle Q recomputed: "${c}"`);
        assert.ok(q.answerDisplay.includes('alternate') && q.answerDisplay.includes('co-interior'), 'both reasons named');
    },

    'proof-reasons'(q, diff) {
        const c = q.clue;
        const correct = correctOption(q);
        if (/validly proves/.test(c)) return checkChoiceOfReason(q, c, correct);
        const proofSteps = lines(c).filter((l) => /^\d\. /.test(l));
        assert.ok(proofSteps.length >= 4 && proofSteps.length <= 5, `proof is 4-5 steps: "${c}"`);
        assert.equal(stepLine(c).length, 1, `exactly one step marked [ ? ]: "${c}"`);
        const step = stepLine(c)[0];

        if (diff === 'Easy') {
            // Lookup: the given facts decide the one valid congruence test.
            const hasRight = /= 90/.test(c);
            const sideFacts = proofSteps.filter((l) => !l.includes('\\angle') && /\$\w\w = \w\w\$/.test(l) && !l.includes('[ ? ]')).length;
            const angleFacts = proofSteps.filter((l) => l.includes('\\angle') && !l.includes('[ ? ]')).length;
            const VALID_FOR = [
                { when: hasRight, test: 'RHS' },
                { when: !hasRight && sideFacts === 3 && angleFacts === 0, test: 'SSS' },
                { when: !hasRight && sideFacts === 2 && angleFacts === 1, test: 'SAS' },
                { when: !hasRight && sideFacts === 1 && angleFacts === 2, test: 'AAS' },
            ];
            const hits = VALID_FOR.filter((r) => r.when);
            assert.equal(hits.length, 1, `one template matches the givens: "${c}"`);
            assert.equal(correct, hits[0].test, `valid congruence test for the givens: "${c}"`);
            assert.ok(['SSS', 'SAS', 'AAS', 'RHS'].includes(correct));
            return;
        }
        if (diff === 'Medium') {
            // Lookup: the missing step's statement picks the reason that fits it.
            const TEMPLATES = [
                { re: /\\angle (\w)O(\w) = \\angle (\w)O(\w)\$, \[ \? \]/, reason: 'vertically opposite angles' },
                { re: /\\angle (\w)(\w)(\w) = \\angle (\w)(\w)(\w)\$, \[ \? \]/, reason: 'alternate angles' },
                { re: /\$(\w)(\w) = \1\2\$, \[ \? \]/, reason: 'common side' },
                { re: /\$(\w)(\w) = (\w)(\w)\$, \[ \? \]/, reason: 'given' },
            ];
            const hit = TEMPLATES.find((t) => t.re.test(step));
            assert.ok(hit, `known Medium step template: "${step}"`);
            assert.equal(correct, hit.reason, `reason fits the step "${step}": "${c}"`);
            assert.equal(optionText(c).length, 4);
            return;
        }
        // Hard
        if (/corresponding sides/.test(step)) {
            // Parallelogram diagonals: the statement is AO = CO and BO = DO.
            const valid = /^\$(\w)O = (\w)O\$ and \$(\w)O = (\w)O\$$/;
            assert.ok(valid.test(correct), `statement is the diagonal bisection: "${correct}"`);
            const bad = optionText(c).filter((t) => t !== correct);
            assert.ok(bad.every((t) => !valid.test(t)), 'distractors are not the valid statement');
            return;
        }
        if (/corresponding angles/.test(step)) {
            // Isosceles apex: ∠QPM = ∠RPM (same apex and midpoint letters, different base letters).
            const valid = /^\$\\angle (\w)(\w)(\w) = \\angle (\w)(\w)(\w)\$$/.exec(correct);
            assert.ok(valid, `statement is an angle equality: "${correct}"`);
            assert.equal(valid[2], valid[5], 'same apex letter on both angles');
            assert.equal(valid[3], valid[6], 'same midpoint letter on both angles');
            assert.notEqual(valid[1], valid[4], 'different base letters');
            return;
        }
        assert.fail(`unknown Hard proof template: "${c}"`);
    },
};

// Which proposed reason validly proves congruence, given the data in the clue.
function checkChoiceOfReason(q, c, correct) {
    const data = /\\angle/.test(c) ? 'SAS' : 'SSS';
    const codes = optionText(c).map((t) => t.match(/^([A-Z]{3}):/)[1]);
    const correctCode = correct.match(/^([A-Z]{3}):/)[1];
    assert.equal(correctCode, data, `valid reason for the data: "${c}"`);
    assert.equal(codes.filter((k) => k === data).length, 1, 'only one valid reason');
    assert.equal(q.answerDisplay.slice(q.answerDisplay.indexOf(' ') + 1), correct, 'display text');
}

// Plausibility applies to every question regardless of op.
function checkCommon(q, diff) {
    assert.equal(typeof q.clue, 'string');
    assert.ok(q.answer !== undefined && q.answer !== '', 'answer present');
    assert.ok(typeof q.worked === 'string' && q.worked.length > 0 && !q.worked.includes('\n'), 'one-line worked solution');
    assert.ok(diff === 'Easy' || diff === 'Medium' || diff === 'Hard');
}

// ---- direct calls to the fns ------------------------------------------------------
for (const key of Object.keys(CHECK)) {
    for (const diff of DIFFS) {
        test(`${key} ${diff}: fn recomputes every answer (${SEEDS} seeds)`, () => {
            const { fn } = EXAM_OPS[TOPIC][key];
            for (let seed = 1; seed <= SEEDS; seed++) {
                const q = fn(mulberry32(seed * 7919 + 17), diff, { stage: 'Stage 5' });
                assert.ok(q, `${key}/${diff}/seed${seed} produced a question`);
                checkCommon(q, diff);
                try {
                    CHECK[key](q, diff);
                } catch (e) {
                    e.message = `${key}/${diff}/seed${seed}: ${e.message}`;
                    throw e;
                }
            }
        });
    }
}

// ---- through the generator dispatcher --------------------------------------------
for (const key of Object.keys(CHECK)) {
    test(`${key}: generateMathsQuestions pages recompute and fill (Easy/Medium/Hard)`, () => {
        const stage = key === 'proof-reasons' ? 'Stage 5' : 'Stage 4';
        const realError = console.error;
        console.error = () => {};
        try {
            for (const diff of DIFFS) {
                for (const seed of [11, 4242, 987654]) {
                    const qs = generateMathsQuestions({
                        subTopic: TOPIC, subOpsFilter: { [TOPIC]: [key] }, difficulty: diff,
                        count: 12, seed, stage, includePath: true,
                    });
                    assert.ok(qs.length >= 10, `${key}/${diff}/seed${seed} fills a page: ${qs.length}`);
                    for (const q of qs) CHECK[key](q, diff);
                }
            }
        } finally { console.error = realError; }
    });
}

// ---- figures are possible and the lookup tables cover every generated template -----
test('proof templates: every generated proof has one [ ? ] step and at most 5 steps', () => {
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= SEEDS; seed++) {
            const q = EXAM_OPS[TOPIC]['proof-reasons'].fn(mulberry32(seed * 104729), diff, { stage: 'Stage 5' });
            const steps = lines(q.clue).filter((l) => /^\d\. /.test(l));
            assert.ok(steps.length <= 5, `≤5 steps: "${q.clue}"`);
            if (!/validly proves/.test(q.clue)) assert.equal(stepLine(q.clue).length, 1, `one [ ? ] step: "${q.clue}"`);
            assert.equal(optionText(q.clue).length, 4);
            assert.ok(!q.clue.includes('  '), 'no double spaces in the clue');
        }
    }
});
