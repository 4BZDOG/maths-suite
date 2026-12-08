// =============================================================
// test/topics/exam-probability.test.mjs — exam-style probability variants
// (generators/exam/probability.js). Every answer is recomputed from the
// diagram data and the numbers in the clue, using exact integer fractions.
// The generator's own answer is never trusted.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { EXAM_OPS } from '../../generators/exam/probability.js';
import { mulberry32 } from '../../generators/genUtils.js';

const DIFFS = ['Easy', 'Medium', 'Hard'];
const SEEDS = Array.from({ length: 150 }, (_, i) => (i + 1) * 7919 + 13);

// ── Exact fractions as [num, den] with integer arithmetic ────────────────────
const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));
const frac = (n, d) => { const g = gcd(n, d) || 1; return [n / g, d / g]; };
const eq = (a, b) => a[0] * b[1] === b[0] * a[1];
const mul = (a, b) => frac(a[0] * b[0], a[1] * b[1]);
const add = (a, b) => frac(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
const sub1 = (a) => frac(a[1] - a[0], a[1]);
const parseP = (s) => {                  // "3/5" from a tree branch
    const [n, d] = String(s).split('/').map(Number);
    return frac(n, d);
};
// Answer string → exact fraction ("$\frac{3}{10}$", "$\frac{1}{4}$", "1/4", "2"); decimals → null.
function parseAns(ans) {
    const s = String(ans);
    let m = s.match(/\\frac\{(\d+)\}\{(\d+)\}/);
    if (m) return frac(Number(m[1]), Number(m[2]));
    if (/^\$?\d+\$?$/.test(s)) return [Number(s.replace(/\$/g, '')), 1];
    m = s.match(/^(\d+)\/(\d+)$/);
    if (m) return frac(Number(m[1]), Number(m[2]));
    return null;
}
const questionPart = (clue) => clue.slice(clue.lastIndexOf('Find the probability that') >= 0
    ? clue.lastIndexOf('Find the probability that') : 0);

// ── Tree (two stages): probabilities from the diagram ────────────────────────
function checkTree(q) {
    const d = q.diagram;
    const p = parseP(d.first[0].p), r = parseP(d.second[0][0].p);
    // Every stage sums to one (diagram integrity).
    assert.ok(eq(add(parseP(d.first[0].p), parseP(d.first[1].p)), [1, 1]), `first stage: ${q.clue}`);
    d.second.forEach((br) => assert.ok(eq(add(parseP(br[0].p), parseP(br[1].p)), [1, 1]), `second: ${q.clue}`));
    const qp = questionPart(q.clue);
    let expected;
    if (/exactly one/.test(qp)) {
        expected = add(mul(p, sub1(r)), mul(sub1(p), r));
    } else if (/miss|fail|wrong|neither/.test(qp)) {
        expected = mul(sub1(p), sub1(r));
    } else {
        expected = mul(p, r);
    }
    const got = parseAns(q.answer);
    assert.ok(got, `answer not a fraction: ${q.answer}`);
    assert.ok(eq(got, expected), `tree: ${q.clue} → ${q.answer}, expected ${expected.join('/')}`);
}

// ── Sample-space grid: count outcomes directly from the table ────────────────
const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);
function checkGrid(q) {
    const { head, rows } = q.diagram;
    const L = head.slice(1);
    assert.equal(rows.length, 4, 'grid has four rows');
    const cells = rows.flatMap((row, i) => row.slice(1).map((c, j) => ({ c, x: L[i], y: L[j] })));
    const outcomes = cells.filter((o) => o.c !== '');
    const blank = cells.length - outcomes.length > 0;
    // Each non-blank cell is the pair x then y.
    for (const o of outcomes) assert.equal(o.c, `${o.x}${o.y}`, `cell ${o.c} in ${q.clue}`);
    const total = outcomes.length;
    assert.equal(total, blank ? 12 : 16, `outcome count in ${q.clue}`);
    const qp = questionPart(q.clue);
    let count;
    if (/both cards are vowels/.test(qp)) count = outcomes.filter((o) => VOWELS.has(o.x) && VOWELS.has(o.y)).length;
    else if (/both cards are consonants/.test(qp)) count = outcomes.filter((o) => !VOWELS.has(o.x) && !VOWELS.has(o.y)).length;
    else if (/first card is a vowel and the second card is a consonant/.test(qp)) count = outcomes.filter((o) => VOWELS.has(o.x) && !VOWELS.has(o.y)).length;
    else if (/same letter/.test(qp)) count = outcomes.filter((o) => o.x === o.y).length;
    else assert.fail(`unrecognised grid question: ${q.clue}`);
    // Without replacement the blank cells must be exactly the diagonal.
    if (blank) for (const o of cells) assert.equal(o.c === '', o.x === o.y, `diagonal in ${q.clue}`);
    const got = parseAns(q.answer);
    assert.ok(got, `answer not a fraction: ${q.answer}`);
    assert.ok(eq(got, frac(count, total)), `grid: ${q.clue} → ${q.answer}, expected ${count}/${total}`);
}

// ── Coin then spinner: count sectors by colour from the diagram ─────────────
function checkSpinner(q) {
    const s = q.diagram.sectors;
    const n = s.length;
    const count = (c) => s.filter((x) => x.color === c).length;
    const r = count('red'), b = count('blue'), g = count('green');
    assert.equal(r + b + g, n, 'every sector has a colour');
    const clueN = Number(q.clue.match(/spinner with \$(\d+)\$ equal sectors/)[1]);
    assert.equal(clueN, n, `sector count in ${q.clue}`);
    const qp = questionPart(q.clue);
    let k;
    if (/not red/.test(qp)) k = n - r;
    else if (/blue sector/.test(qp)) k = b;
    else if (/green sector/.test(qp)) k = g;
    else assert.fail(`unrecognised spinner question: ${q.clue}`);
    const expected = frac(k, 2 * n);
    const got = parseAns(q.answer);
    assert.ok(got && eq(got, expected), `spinner: ${q.clue} → ${q.answer}`);
}

// ── Three independent stages: exact integer arithmetic, rounded to 3 d.p. ───
function checkThreeIndependent(q) {
    const m = q.clue.match(/\$(0\.\d+)\$/);
    assert.ok(m, `no probability in ${q.clue}`);
    const s = m[1];
    const dp = s.split('.')[1].length;
    const pInt = Number(s.replace('.', ''));
    const D = 10 ** (3 * dp);
    const cube = pInt ** 3;
    const qp = questionPart(q.clue);
    let X;
    if (/Find the probability that all three /.test(qp)) X = cube;
    else if (/Find the probability that at least one /.test(qp)) X = D - cube;
    else assert.fail(`unrecognised three-stage question: ${q.clue}`);
    // Round half up to 3 d.p. using integers: X/D rounded to thousandths.
    const thousandths = Math.floor((2000 * X + D) / (2 * D));
    assert.equal(q.answer, (thousandths / 1000).toFixed(3), `three-stage: ${q.clue}`);
    assert.match(q.answer, /^\d\.\d{3}$/, 'three decimal places');
}

// ── Three draws without replacement: enumerate every 3-subset ───────────────
function checkDraws(q) {
    const r = Number(q.clue.match(/\$(\d+)\$ red/)[1]);
    const b = Number(q.clue.match(/\$(\d+)\$ blue/)[1]);
    const N = r + b;
    const items = Array.from({ length: N }, (_, i) => (i < r ? 'R' : 'B'));
    let total = 0, hit = 0;
    const isTwoRed = /exactly two red/.test(q.clue);
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) for (let k = j + 1; k < N; k++) {
        total++;
        const reds = [i, j, k].filter((x) => items[x] === 'R').length;
        const blues = 3 - reds;
        if (isTwoRed ? reds === 2 : blues >= 1) hit++;
    }
    const got = parseAns(q.answer);
    assert.ok(got && eq(got, frac(hit, total)), `draws: ${q.clue} → ${q.answer}, expected ${hit}/${total}`);
}

// ── Two-way table: fill the '?' cells from the totals, then the probability ─
function checkTwoWay(q) {
    const { rows } = q.diagram;
    const B = rows[0][3], G = rows[1][3], U = rows[2][1], T = rows[2][3], g2 = rows[1][2];
    assert.equal(rows[0][3] + rows[1][3], T, 'row totals sum to the total');
    assert.equal(U + (T - U), T, 'bus and no-bus totals');
    // Solve from totals: girls who take the bus, then boys who take it, then boys who do not.
    const g1 = G - g2, b1 = U - g1, b2 = B - b1;
    assert.ok(g1 > 0 && b1 > 0 && b2 > 0, `non-positive cell in ${q.clue}`);
    assert.equal(b2 + g2, T - U, 'no-bus column adds up');
    const clueT = Number(q.clue.match(/group of \$(\d+)\$ students/)[1]);
    assert.equal(clueT, T, `total in ${q.clue}`);
    // Medium: a boy or a bus rider (boys + bus riders - boys who ride the bus). Hard: a girl who takes the bus.
    const hard = /Given that a student is a girl/.test(q.clue);
    if (!hard) assert.match(q.clue, /Find the probability that a student chosen at random is a boy or takes the bus\.$/, q.clue);
    const expected = hard ? frac(g1, G) : frac(B + U - b1, T);
    const got = parseAns(q.answer);
    assert.ok(got && eq(got, expected), `two-way: ${q.clue} → ${q.answer}`);
}

// ── Venn (two sets, words and diagram): regions from the set totals ─────────
// The lead sentence names the set of sets.a first; the question names sets by those names.
function checkVenn(q) {
    const d = q.diagram;
    const T = d.total, nA = d.sets.a, nB = d.sets.b, both = d.regions.ab;
    const m = q.clue.match(/group of \$(\d+)\$ students, \$(\d+)\$ are in the (.+?), \$(\d+)\$ are in the (.+?) and \$(\d+)\$ are in both\./);
    assert.ok(m, `venn clue shape: ${q.clue}`);
    assert.deepEqual([+m[1], +m[2], +m[4], +m[6]], [T, nA, nB, both], `venn data: ${q.clue}`);
    const [P1, P2] = [m[3], m[5]];
    const sets = { [P1]: { n: nA, only: nA - both }, [P2]: { n: nB, only: nB - both } };
    const out = T - (nA + nB - both);
    assert.ok(sets[P1].only > 0 && sets[P2].only > 0 && out > 0, `venn region: ${q.clue}`);
    const qp = q.clue.slice(m[0].length);
    let expected, g;
    if ((g = qp.match(/Given that the student (is not|is) in the (.+?), find the probability that (?:they are also|they are) in the (.+?)\.$/))) {
        const [notGiven, G, F] = [g[1] === 'is not', g[2], g[3]];
        assert.ok(sets[G] && sets[F] && G !== F, `venn names: ${q.clue}`);
        // Given in G: both / |G|. Given not in G: (F only) / (T - |G|).
        expected = notGiven ? frac(sets[F].only, T - sets[G].n) : frac(both, sets[G].n);
    } else if ((g = qp.match(/Find the probability that the student is in the (.+?) only\.$/))) {
        assert.ok(sets[g[1]], `venn names: ${q.clue}`);
        expected = frac(sets[g[1]].only, T);
    } else if (/Find the probability that the student is in neither the .+ nor the .+\.$/.test(qp)) {
        expected = frac(out, T);
    } else if (/Find the probability that the student is in either the .+ or the .+, or both\.$/.test(qp)) {
        expected = frac(T - out, T);
    } else assert.fail(`unrecognised venn question: ${q.clue}`);
    const got = parseAns(q.answer);
    assert.ok(got && eq(got, expected), `venn: ${q.clue} → ${q.answer}`);
}

function checkByDiagram(q) {
    const t = q.diagram?.type;
    if (t === 'tree') return checkTree(q);
    if (t === 'table') return /incomplete/.test(q.clue) ? checkTwoWay(q) : checkGrid(q);
    if (t === 'spinner') return checkSpinner(q);
    if (t === 'venn') return checkVenn(q);
    // No diagram: the three-stage (decimal) and draws-without-replacement items.
    if (/Give your answer correct to/.test(q.clue)) return checkThreeIndependent(q);
    return checkDraws(q);
}

function assertWellFormed(q, label) {
    assert.ok(q.clue && q.answer != null, `${label}: missing clue or answer`);
    assert.ok(typeof q.worked === 'string' && q.worked.length > 0, `${label}: missing worked line`);
    assert.ok(!String(q.answer).includes('NaN'), `${label}: NaN answer`);
}

// ── tree-grid: direct calls, every difficulty, many seeds ───────────────────
test('tree-grid: every answer is recomputed from the diagram or clue numbers', () => {
    const fn = EXAM_OPS.Probability['tree-grid'].fn;
    let checked = 0;
    for (const diff of DIFFS) {
        for (const seed of SEEDS) {
            const q = fn(mulberry32(seed), diff, { stage: 'Stage 5' });
            assert.ok(q, `${diff}/seed${seed}: tree-grid returned null`);
            assertWellFormed(q, `${diff}/seed${seed}`);
            checkByDiagram(q);
            checked++;
        }
    }
    assert.ok(checked >= 3 * SEEDS.length, `only ${checked} tree-grid questions checked`);
});

test('tree-grid: each difficulty covers its own kinds', () => {
    const fn = EXAM_OPS.Probability['tree-grid'].fn;
    const kinds = { Easy: new Set(), Medium: new Set(), Hard: new Set() };
    for (const diff of DIFFS) {
        for (const seed of SEEDS) {
            const q = fn(mulberry32(seed), diff, { stage: 'Stage 5' });
            const t = q.diagram?.type ?? (/Give your answer correct to/.test(q.clue) ? 'words3' : 'words');
            kinds[diff].add(t);
        }
    }
    assert.ok(kinds.Easy.has('tree') && kinds.Easy.has('table'), 'Easy: trees and grids');
    assert.ok(kinds.Medium.has('tree') && kinds.Medium.has('spinner') && kinds.Medium.has('table'), 'Medium: tree, spinner and grid');
    assert.ok(kinds.Hard.has('words3') && kinds.Hard.has('words'), 'Hard: three-stage and draws');
});

// ── Worked lines: never repeat an identical value ───────────────────────────
test('worked lines never repeat an identical value (no "= \\frac{a}{b}" and no "x ≈ x")', () => {
    const ops = [['tree-grid', DIFFS], ['two-way', ['Medium', 'Hard']], ['venn', ['Medium', 'Hard']]];
    let checked = 0;
    for (const [op, diffs] of ops) {
        const fn = EXAM_OPS.Probability[op].fn;
        for (const diff of diffs) {
            for (const seed of SEEDS) {
                const q = fn(mulberry32(seed), diff, { stage: 'Stage 5' });
                if (!q) continue;
                assert.doesNotMatch(q.worked, /P = \\frac\{(\d+)\}\{(\d+)\} = \\frac\{\1\}\{\2\}/, `${op}/${diff}: ${q.worked}`);
                assert.doesNotMatch(q.worked, /(\d+(?:\.\d+)?) \\approx \1(?!\d)/, `${op}/${diff}: ${q.worked}`);
                checked++;
            }
        }
    }
    assert.ok(checked > 600, `only ${checked} worked lines checked`);
});

// ── two-way (Path variant) and venn (Path variant) ──────────────────────────
test('two-way variant: table completed from totals, answer recomputed', () => {
    const fn = EXAM_OPS.Probability['two-way'].fn;
    let checked = 0;
    for (const diff of ['Medium', 'Hard']) {
        for (const seed of SEEDS) {
            const q = fn(mulberry32(seed), diff, { stage: 'Stage 5' });
            assert.ok(q, `${diff}/seed${seed}: two-way returned null`);
            assertWellFormed(q, `${diff}/seed${seed}`);
            checkTwoWay(q);
            checked++;
        }
    }
    assert.ok(checked > 200, `only ${checked} two-way questions checked`);
    for (const seed of SEEDS.slice(0, 20)) assert.equal(fn(mulberry32(seed), 'Easy', {}), null, 'Easy falls back');
});

test('venn variant: Medium (only / neither / either) and Hard (conditional), answers recomputed', () => {
    const fn = EXAM_OPS.Probability.venn.fn;
    const forms = { Medium: new Set(), Hard: new Set() };
    for (const diff of ['Medium', 'Hard']) {
        for (const seed of SEEDS) {
            const q = fn(mulberry32(seed), diff, { stage: 'Stage 5' });
            assert.ok(q, `${diff}/seed${seed}: venn returned null`);
            assertWellFormed(q, `${diff}/seed${seed}`);
            assert.equal(q.diagram.regions.a, '?', 'regions are shown as ?');
            checkVenn(q);
            assert.equal(/Given that/.test(q.clue), diff === 'Hard', `${diff} kind: ${q.clue}`);
            if (diff === 'Medium') {
                if (/ only\.$/.test(q.clue)) forms.Medium.add('only');
                else if (/neither/.test(q.clue)) forms.Medium.add('neither');
                else if (/either/.test(q.clue)) forms.Medium.add('either');
            } else {
                forms.Hard.add(/is not in the/.test(q.clue) ? 'given-not-in' : 'given-in');
            }
        }
    }
    assert.deepEqual([...forms.Medium].sort(), ['either', 'neither', 'only']);
    assert.deepEqual([...forms.Hard].sort(), ['given-in', 'given-not-in']);
    for (const seed of SEEDS.slice(0, 20)) assert.equal(fn(mulberry32(seed), 'Easy', {}), null, 'Easy falls back');
});

// ── Through the dispatcher: the op generates at every difficulty ────────────
test('tree-grid via generateMathsQuestions: generates, and every answer recomputes', () => {
    for (const diff of DIFFS) {
        let count = 0;
        for (let seed = 1; seed <= 30; seed++) {
            const qs = generateMathsQuestions({
                subTopic: 'Probability', difficulty: diff, count: 6, seed,
                stage: 'Stage 5', includePath: true, subOpsFilter: { Probability: ['tree-grid'] },
            });
            for (const q of qs) {
                if (!q.worked) continue;
                checkByDiagram(q);
                count++;
            }
        }
        assert.ok(count > 40, `${diff}: only ${count} questions via the dispatcher`);
    }
});
