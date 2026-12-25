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
import { keepVariantsOf } from '../_helpers.mjs';

// Questions read from a drawing are worked out again in chance-pictures.test.mjs.
keepVariantsOf('Probability', EXAM_OPS);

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

// Every $n$ in a clue, in order.
const dollarNums = (clue) => [...clue.matchAll(/\$(\d+)\$/g)].map((m) => Number(m[1]));

// ── Venn 9A S2 (Medium, reverse): the overlap from the total and the neither count ──
// Lead numbers, in order: total, the two set sizes, neither. The overlap is hidden on the diagram.
function checkVennReverse(q) {
    const d = q.diagram;
    const [T, nA, nB, out] = dollarNums(q.clue);
    assert.deepEqual([d.total, d.sets.a, d.sets.b, d.regions.out], [T, nA, nB, out], `reverse venn data: ${q.clue}`);
    assert.deepEqual([d.regions.a, d.regions.ab, d.regions.b], ['?', '?', '?'], `reverse venn hides the overlap: ${q.clue}`);
    const both = nA + nB - (T - out);                 // students in at least one group, removed from the sum
    assert.ok(both > 0 && nA - both > 0 && nB - both > 0, `reverse venn regions: ${q.clue}`);
    const got = parseAns(q.answer);
    assert.ok(got && eq(got, frac(both, T)), `reverse venn: ${q.clue} → ${q.answer}, expected ${both}/${T}`);
}

// ── Venn 9A S4 (Hard, algebra): neither = k × both; then a conditional on one set ──
// Lead numbers, in order: total, the two set sizes, k. Let x be the overlap: |A| + |B| − x + kx = total.
function checkVennAlgebra(q) {
    const d = q.diagram;
    const [T, nA, nB, k] = dollarNums(q.clue);
    assert.deepEqual([d.total, d.sets.a, d.sets.b], [T, nA, nB], `algebra venn data: ${q.clue}`);
    const names = [...q.clue.matchAll(/\$(\d+)\$ (?:students )?play (\w+)/g)].map((m) => [m[2].toLowerCase(), Number(m[1])]);
    assert.equal(names.length, 2, `algebra venn lead: ${q.clue}`);
    const [sA, sB] = names;                          // sA is set a (its size nA), sB is set b (nB)
    assert.deepEqual([sA[1], sB[1]], [nA, nB], `algebra venn names: ${q.clue}`);
    const x = (T - nA - nB) / (k - 1);
    assert.ok(Number.isInteger(x) && x > 0 && x < Math.min(nA, nB), `algebra venn overlap: ${q.clue}`);
    const g = q.clue.match(/Given that the student does not play (\w+), find the probability that they play (\w+)\./);
    assert.ok(g, `algebra venn question: ${q.clue}`);
    const [notPlay, play] = [g[1].toLowerCase(), g[2].toLowerCase()];
    const [sNot, sPlay] = [names.find((s) => s[0] === notPlay), names.find((s) => s[0] === play)];
    assert.ok(sNot && sPlay && sNot !== sPlay, `algebra venn sets: ${q.clue}`);
    // Students who do not play `notPlay` are everyone outside its set; of them, those who play `play` only.
    const expected = frac(sPlay[1] - x, T - sNot[1]);
    const got = parseAns(q.answer);
    assert.ok(got && eq(got, expected), `algebra venn: ${q.clue} → ${q.answer}, expected ${expected.join('/')}`);
}

// ── Venn (two sets, words and diagram): regions from the set totals ─────────
// The lead sentence names the set of sets.a first; the question names sets by those names.
function checkVenn(q) {
    if (/ in both groups\.$/.test(q.clue)) return checkVennReverse(q);
    if (/does not play/.test(q.clue)) return checkVennAlgebra(q);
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

// ── 9B S2 (Medium, reverse): the group size from the ordered pairs, n(n − 1) = k ──
function checkOrderedPairs(q) {
    const k = dollarNums(q.clue);
    assert.equal(k.length, 1, `ordered pairs: one number in ${q.clue}`);
    const n = Number(q.answer);
    assert.ok(Number.isInteger(n) && n >= 2, `group size: ${q.clue} → ${q.answer}`);
    // Enumerate the ordered pairs of n different people and count them, rather than trusting n(n − 1).
    const pairs = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => [i, j]))
        .flat().filter(([i, j]) => i !== j);
    assert.equal(pairs.length, k[0], `ordered pairs of ${n} people: ${q.clue}`);
}

// ── 9B S3 (Medium, MC): two-digit numbers from cards drawn without replacement ──
// Enumerate every ordered pair of different cards; a pair starting with 0 is not a two-digit number.
function checkTwoDigitMC(q) {
    const digits = dollarNums(q.clue.split('\n')[0]).map(String);
    const opts = [...q.clue.matchAll(/^\(([A-D])\) \$(\d+)\$$/gm)].map((m) => ({ letter: m[1], v: Number(m[2]) }));
    assert.equal(opts.length, 4, `four options: ${q.clue}`);
    const counted = digits.flatMap((x, i) => digits.flatMap((y, j) => (i === j || x === '0' ? [] : [x + y])));
    const expected = counted.length;
    assert.equal(new Set(counted).size, counted.length, `two-digit numbers are distinct: ${q.clue}`);
    const right = opts.find((o) => o.v === expected);
    assert.ok(right, `correct count ${expected} among options: ${q.clue}`);
    assert.equal(q.answer, right.letter, `answer letter: ${q.clue}`);
    assert.equal(new Set(opts.map((o) => o.v)).size, 4, `distinct options: ${q.clue}`);
    // The distractors are the slips: n² (with replacement), and n(n − 1) or n(n − 1) ÷ 2 for the rule and order.
    const n = digits.length;
    const slips = [n * n, digits.includes('0') ? n * (n - 1) : n * (n - 1) / 2];
    for (const s of slips) assert.ok(opts.some((o) => o.v === s), `slip ${s} among options: ${q.clue}`);
}

// ── 9B S4 (Hard): two named people both chosen (or one of them first), drawn in order ──
// Enumerate every ordered pair of different people from the named group.
function checkNamedPair(q) {
    const lead = q.clue.match(/(?:from a group of \$(\d+)\$ people: |from \$(\d+)\$ students named )([^.]+)\./);
    assert.ok(lead, `named-pair lead: ${q.clue}`);
    const n = Number(lead[1] ?? lead[2]);
    const names = lead[3].split(/, | and /);
    assert.equal(names.length, n, `names listed: ${q.clue}`);
    const ask = q.clue.slice(q.clue.lastIndexOf('Find the probability'));
    const pairs = names.flatMap((x, i) => names.flatMap((y, j) => (i === j ? [] : [[x, y]])));
    let hit, m;
    if ((m = ask.match(/that (\w+) and (\w+) are both picked\./))) {
        hit = pairs.filter(([x, y]) => [x, y].includes(m[1]) && [x, y].includes(m[2]));
    } else if ((m = ask.match(/exactly one of (\w+) and (\w+) is picked\./))) {
        hit = pairs.filter(([x, y]) => [x, y].includes(m[1]) !== [x, y].includes(m[2]));
    } else if ((m = ask.match(/that (\w+) is picked first\./))) {
        hit = pairs.filter(([x]) => x === m[1]);
    } else assert.fail(`unrecognised named-pair question: ${q.clue}`);
    for (const p of m.slice(1)) assert.ok(names.includes(p), `${p} is in the group: ${q.clue}`);
    assert.equal(pairs.length, n * (n - 1), `ordered pairs: ${q.clue}`);
    const got = parseAns(q.answer);
    assert.ok(got && eq(got, frac(hit.length, pairs.length)), `named pair: ${q.clue} → ${q.answer}, expected ${hit.length}/${pairs.length}`);
}

// ── complementary 9A S1 (Easy): a letter of a word; every letter tile counts ───
function checkLetters(q) {
    const word = q.clue.match(/\\text\{([A-Z]+)\}/)[1];
    const L = [...word], N = L.length;
    const hit = q.clue.match(/(?:not|show) \$\\text\{([A-Z])\}\$/);
    const excluded = hit ? L.filter((x) => x === hit[1]).length : L.filter((x) => 'AEIOU'.includes(x)).length;
    assert.ok(excluded >= 1, `letter is in the word: ${q.clue}`);
    const got = parseAns(q.answer);
    assert.ok(got && eq(got, frac(N - excluded, N)), `letters: ${q.clue} → ${q.answer}, expected ${N - excluded}/${N}`);
}

// ── experimental 9B S1 (Easy) and multi-event Easy: relative frequency and expected count ──
function checkRelFreq(q) {
    const tm = q.clue.match(/(?:rolled|tossed) \$(\d+)\$ times/);
    assert.ok(tm, `trials: ${q.clue}`);
    const T = Number(tm[1]);
    const counts = Object.fromEntries([...q.clue.matchAll(/([A-Za-z]+): \$(\d+)\$/g)].map((m) => [m[1], Number(m[2])]));
    assert.equal(Object.values(counts).reduce((a, b) => a + b, 0), T, `counts add to the trials: ${q.clue}`);
    const fav = /one or a six/.test(q.clue) ? counts.One + counts.Six : counts[q.clue.match(/"([^"]+)"/)[1]];
    assert.ok(Number.isInteger(fav), `favourable count: ${q.clue}`);
    if (/expect/.test(q.clue)) {
        const N = Number(q.clue.match(/next \$(\d+)\$ (?:rolls|tosses)/)[1]);
        assert.ok((N * fav) % T === 0, `whole expected count: ${q.clue}`);
        assert.equal(Number(q.answer), (N * fav) / T, `expected count: ${q.clue} → ${q.answer}`);
    } else {
        const got = parseAns(q.answer);
        assert.ok(got && eq(got, frac(fav, T)), `relative frequency: ${q.clue} → ${q.answer}, expected ${fav}/${T}`);
    }
}

// ── conditional 9A S3 (Medium, MC): the correct option, and the misconception distractors ──
function checkConditionalMC(q) {
    const m = q.clue.match(/group of \$(\d+)\$ students, \$(\d+)\$ study (\w+), \$(\d+)\$ study (\w+), and \$(\d+)\$ study both\. Given that a student studies (\w+), find the probability that they also study (\w+)\./);
    assert.ok(m, `conditional MC shape: ${q.clue}`);
    const [T, nA, A, nB, B, both] = [+m[1], +m[2], m[3], +m[4], m[5], +m[6]];
    const [given, find] = [m[7], m[8]];
    assert.ok([A, B].includes(given) && [A, B].includes(find) && given !== find, `conditional names: ${q.clue}`);
    const gN = given === A ? nA : nB, fN = find === A ? nA : nB;
    assert.ok(both > 0 && both < gN && both < fN, `conditional counts: ${q.clue}`);
    const opts = [...q.clue.matchAll(/^\(([A-D])\) \$\\frac\{(\d+)\}\{(\d+)\}\$$/gm)]
        .map((o) => ({ letter: o[1], n: +o[2], d: +o[3] }));
    assert.equal(opts.length, 4, `four options: ${q.clue}`);
    assert.equal(new Set(opts.map((o) => `${o.n}/${o.d}`)).size, 4, `distinct options: ${q.clue}`);
    const right = opts.find((o) => eq([o.n, o.d], frac(both, gN)));
    assert.ok(right, `correct option present: ${q.clue}`);
    assert.equal(q.answer, right.letter, `answer letter: ${q.clue}`);
    assert.equal(q.answerDisplay, `(${right.letter}) $\\frac{${right.n}}{${right.d}}$`, `answer text: ${q.clue}`);
    // The slips: both out of the whole group (14/60), the complement (16/30), and the reversed condition (14/19).
    const slips = [frac(both, T), frac(gN - both, gN), frac(both, fN)];
    for (const s of slips) {
        assert.ok(opts.some((o) => o !== right && eq([o.n, o.d], s)), `slip ${s.join('/')} among options: ${q.clue}`);
    }
}

function checkByDiagram(q) {
    const t = q.diagram?.type;
    if (t === 'tree') return checkTree(q);
    if (t === 'table') return /incomplete/.test(q.clue) ? checkTwoWay(q) : checkGrid(q);
    if (t === 'spinner') return checkSpinner(q);
    if (t === 'venn') return checkVenn(q);
    // No diagram: the three-stage (decimal), the Year 9 (9B) word forms, and draws without replacement.
    if (/Give your answer correct to/.test(q.clue)) return checkThreeIndependent(q);
    if (q.clue.includes('\n(A) ')) return checkTwoDigitMC(q);
    if (/^\d+$/.test(String(q.answer))) return checkOrderedPairs(q);
    if (/picked/.test(q.clue)) return checkNamedPair(q);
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
    const ops = [['tree-grid', DIFFS], ['two-way', ['Medium', 'Hard']], ['venn', ['Medium', 'Hard']],
        ['complementary', ['Easy']], ['experimental', ['Easy']], ['multi-event', ['Easy']], ['conditional', ['Medium']]];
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
                // The reverse form (9A S2) names "neither" in its lead; it is checked by checkVenn, not counted here.
                if (/ in both groups\.$/.test(q.clue)) continue;
                if (/ only\.$/.test(q.clue)) forms.Medium.add('only');
                else if (/neither/.test(q.clue)) forms.Medium.add('neither');
                else if (/either/.test(q.clue)) forms.Medium.add('either');
            } else {
                // The algebra form (9A S4) asks "does not play", which is a given-not-in question.
                forms.Hard.add(/is not in the|does not play/.test(q.clue) ? 'given-not-in' : 'given-in');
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

// ── Year 9 Path styles (9A S1–S4, 9B S1–S4): each family, recomputed from its clue ──
test('complementary (Easy, Stage 4): P(not X) over a word, every repeated letter counted', () => {
    const fn = EXAM_OPS.Probability.complementary.fn;
    let checked = 0;
    for (const seed of SEEDS) {
        const q = fn(mulberry32(seed), 'Easy', { stage: 'Stage 4' });
        assert.ok(q, `seed${seed}: complementary returned null`);
        assertWellFormed(q, `seed${seed}`);
        checkLetters(q);
        checked++;
    }
    assert.ok(checked > 100, `only ${checked} letter questions checked`);
    for (const diff of ['Medium', 'Hard']) assert.equal(fn(mulberry32(7), diff, {}), null, `${diff} falls back`);
});

test('experimental (Easy, Stage 4): relative frequency and expected count, both forms', () => {
    const fn = EXAM_OPS.Probability.experimental.fn;
    let relFreq = 0, expected = 0;
    for (const seed of SEEDS) {
        const q = fn(mulberry32(seed), 'Easy', { stage: 'Stage 4' });
        assert.ok(q, `seed${seed}: experimental returned null`);
        assertWellFormed(q, `seed${seed}`);
        checkRelFreq(q);
        if (/expect/.test(q.clue)) expected++; else relFreq++;
    }
    assert.ok(relFreq > 30 && expected > 30, `both forms: relative frequency ${relFreq}, expected count ${expected}`);
    for (const diff of ['Medium', 'Hard']) assert.equal(fn(mulberry32(7), diff, {}), null, `${diff} falls back`);
});

test('multi-event (Easy, Stage 5): "one or a six" relative frequency and expected count', () => {
    const fn = EXAM_OPS.Probability['multi-event'].fn;
    let checked = 0;
    for (const seed of SEEDS) {
        const q = fn(mulberry32(seed), 'Easy', { stage: 'Stage 5' });
        assert.ok(q, `seed${seed}: multi-event returned null`);
        assertWellFormed(q, `seed${seed}`);
        assert.match(q.clue, /one or a six/);
        checkRelFreq(q);
        checked++;
    }
    assert.ok(checked > 100, `only ${checked} multi-event questions checked`);
    for (const diff of ['Medium', 'Hard']) assert.equal(fn(mulberry32(7), diff, {}), null, `${diff} falls back`);
});

test('conditional (Medium, Path, MC): the correct option, and the misconception distractors', () => {
    const fn = EXAM_OPS.Probability.conditional.fn;
    let checked = 0;
    for (const seed of SEEDS) {
        const q = fn(mulberry32(seed), 'Medium', { stage: 'Stage 5' });
        assert.ok(q, `seed${seed}: conditional returned null`);
        assertWellFormed(q, `seed${seed}`);
        checkConditionalMC(q);
        checked++;
    }
    assert.ok(checked > 100, `only ${checked} conditional MC questions checked`);
    for (const diff of ['Easy', 'Hard']) assert.equal(fn(mulberry32(7), diff, {}), null, `${diff} falls back`);
});

test('tree-grid 9B styles (Medium reverse and MC, Hard named pair): every answer recomputed, each reached', () => {
    const fn = EXAM_OPS.Probability['tree-grid'].fn;
    const reached = { ordered: 0, twoDigit: 0, named: 0 };
    for (const diff of ['Medium', 'Hard']) {
        for (const seed of SEEDS) {
            const q = fn(mulberry32(seed), diff, { stage: 'Stage 5' });
            assertWellFormed(q, `${diff}/seed${seed}`);
            checkByDiagram(q);
            if (q.clue.includes('\n(A) ')) reached.twoDigit++;
            else if (/^\d+$/.test(String(q.answer))) reached.ordered++;
            else if (/picked/.test(q.clue)) reached.named++;
        }
    }
    assert.ok(reached.ordered > 20 && reached.twoDigit > 20, `Medium reached: ${JSON.stringify(reached)}`);
    assert.ok(reached.named > 20, `Hard reached: ${JSON.stringify(reached)}`);
});

test('venn 9A S2 (Medium reverse) and S4 (Hard algebra): answers recomputed, both forms reached', () => {
    const fn = EXAM_OPS.Probability.venn.fn;
    const reached = { reverse: 0, algebra: 0 };
    for (const seed of SEEDS) {
        const m = fn(mulberry32(seed), 'Medium', { stage: 'Stage 5' });
        assert.ok(m, `Medium seed${seed} null`);
        assertWellFormed(m, `Medium seed${seed}`);
        checkVenn(m);
        if (/ in both groups\.$/.test(m.clue)) reached.reverse++;
        const h = fn(mulberry32(seed), 'Hard', { stage: 'Stage 5' });
        assert.ok(h, `Hard seed${seed} null`);
        assertWellFormed(h, `Hard seed${seed}`);
        checkVenn(h);
        if (/does not play/.test(h.clue)) reached.algebra++;
    }
    assert.ok(reached.reverse > 30 && reached.algebra > 30, `reached: ${JSON.stringify(reached)}`);
});

test('9A/9B variants through the dispatcher: each variant is reached and recomputes', () => {
    const runs = [
        { op: 'complementary', diff: 'Easy', stage: 'Stage 4', includePath: false,
            is: (q) => /\\text\{/.test(q.clue), verify: checkLetters },
        { op: 'experimental', diff: 'Easy', stage: 'Stage 4', includePath: false,
            is: (q) => /with these results/.test(q.clue), verify: checkRelFreq },
        { op: 'multi-event', diff: 'Easy', stage: 'Stage 5', includePath: false,
            is: (q) => /one or a six/.test(q.clue), verify: checkRelFreq },
        { op: 'conditional', diff: 'Medium', stage: 'Stage 5', includePath: true,
            is: (q) => q.clue.includes('\n(A) '), verify: checkConditionalMC },
        { op: 'venn', diff: 'Medium', stage: 'Stage 5', includePath: true,
            is: (q) => / in both groups\.$/.test(q.clue), verify: checkVenn },
        { op: 'venn', diff: 'Hard', stage: 'Stage 5', includePath: true,
            is: (q) => /does not play/.test(q.clue), verify: checkVenn },
    ];
    for (const { op, diff, stage, includePath, is, verify } of runs) {
        let hits = 0;
        for (let seed = 1; seed <= 60; seed++) {
            const qs = generateMathsQuestions({
                subTopic: 'Probability', difficulty: diff, count: 8, seed,
                stage, includePath, subOpsFilter: { Probability: [op] },
            });
            for (const q of qs) {
                if (!q.worked || !is(q)) continue;
                verify(q);
                hits++;
            }
        }
        assert.ok(hits > 5, `${op} ${diff}: only ${hits} variant questions reached through the dispatcher`);
    }
});
