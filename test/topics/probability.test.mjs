// =============================================================
// test/topics/probability.test.mjs — Probability verifiers.
//
// Theoretical: count favourable / total → matches simplified fraction.
// Complementary: P(not A) = 1 − P(A), i.e. (d − n)/d.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, DIFFS, keepVariantsOf } from '../_helpers.mjs';
import { EXAM_OPS as PROBABILITY } from '../../generators/exam/probability.js';

// Questions read from a drawing are worked out again in chance-pictures.test.mjs.
keepVariantsOf('Probability', PROBABILITY);

function gcd(a, b) { return b === 0 ? a : gcd(b, a % b); }
function simplified(n, d) {
    const g = gcd(n, d);
    return [n / g, d / g];
}
function parseFracAnswer(s) {
    // Either "n/d" or "$\frac{n}{d}$" or plain integer
    if (/^\d+$/.test(String(s))) return [Number(s), 1];
    const m = String(s).match(/\\frac\{(\d+)\}\{(\d+)\}/);
    if (m) return [Number(m[1]), Number(m[2])];
    return null;
}

test('Probability theoretical (bag of marbles): answer = favourable/total simplified', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 200; seed++) {
            const qs = gen({
                topic: 'Probability', difficulty: diff, count: 8, seed,
                subOpsFilter: { Probability: ['theoretical'] },
            });
            for (const q of qs) {
                // Easy bag-of-marbles clues use plain English (no P( ) notation):
                // "A bag contains $f$ <colour> and $o$ <colour> marbles. Find the
                //  probability of picking a <colour> marble."
                const m = q.clue.match(/\$(\d+)\$\s+(\w+).*?\$(\d+)\$.*?probability of (?:picking|selecting) (?:a )?(\w+) marble/i);
                if (!m) continue;
                const fav = +m[1], colour = m[2], other = +m[3], target = m[4];
                if (colour.toLowerCase() !== target.toLowerCase()) continue;
                const total = fav + other;
                const [en, ed] = simplified(fav, total);
                const parsed = parseFracAnswer(q.answer);
                assert.ok(parsed, `unparseable probability answer "${q.answer}"`);
                const [an, ad] = parsed;
                assert.equal(`${an}/${ad}`, `${en}/${ed}`,
                    `${diff}/seed${seed}: P(${colour}) ${fav}/${total} → answer ${an}/${ad} (expected ${en}/${ed})`);
                checked++;
            }
        }
    }
    assert.ok(checked > 10, `only ${checked} theoretical-probability questions verified`);
});

test('Probability complementary: P(not E) = 1 − P(E)', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 200; seed++) {
            const qs = gen({
                topic: 'Probability', difficulty: diff, count: 8, seed,
                subOpsFilter: { Probability: ['complementary'] },
            });
            for (const q of qs) {
                if (/at least/i.test(q.clue)) continue;
                // Letters of a word (exam variant, 9A S1): every letter tile counts, repeats included.
                const word = q.clue.match(/\\text\{([A-Z]{5,})\}/);
                if (word) {
                    const L = [...word[1]], N = L.length;
                    const hit = q.clue.match(/(?:not|show) \$\\text\{([A-Z])\}\$/);
                    const excluded = hit ? L.filter((x) => x === hit[1]).length : L.filter((x) => 'AEIOU'.includes(x)).length;
                    const [en, ed] = simplified(N - excluded, N);
                    const parsedWord = parseFracAnswer(q.answer);
                    assert.ok(parsedWord, `unparseable letter complement "${q.answer}": ${q.clue}`);
                    assert.equal(`${parsedWord[0]}/${parsedWord[1]}`, `${en}/${ed}`,
                        `${diff}/seed${seed}: letters of ${word[1]} → ${parsedWord[0]}/${parsedWord[1]} (expected ${en}/${ed})`);
                    checked++;
                    continue;
                }
                const m = q.clue.match(/\\frac\{(\d+)\}\{(\d+)\}/);
                if (!m) continue;
                const n = +m[1], d = +m[2];
                const [en, ed] = simplified(d - n, d);
                const parsed = parseFracAnswer(q.answer);
                assert.ok(parsed, `unparseable complementary answer "${q.answer}"`);
                const [an, ad] = parsed;
                assert.equal(`${an}/${ad}`, `${en}/${ed}`,
                    `${diff}/seed${seed}: complement of ${n}/${d} → ${an}/${ad} (expected ${en}/${ed})`);
                checked++;
            }
        }
    }
    assert.ok(checked > 30, `only ${checked} complementary-probability questions verified`);
});

test('Probability experimental: relative frequency / expected count match the table', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 200; seed++) {
            const qs = gen({
                topic: 'Probability', difficulty: diff, count: 8, seed,
                subOpsFilter: { Probability: ['experimental'] },
            });
            for (const q of qs) {
                // The results are in a table (base generator) or in the clue (exam variant, 9B S1).
                const pairs = q.diagram?.type === 'table' ? q.diagram.head.slice(1).map((l, i) => [l, q.diagram.rows[0][i + 1]])
                    : [...q.clue.matchAll(/([A-Za-z0-9]+): \$(\d+)\$/g)].map(m => [m[1], +m[2]]);
                const total = pairs.reduce((t, p) => t + p[1], 0);
                const tgt = q.clue.match(/"([^"]+)"/);
                if (!tgt) continue;
                const found = pairs.find(p => p[0] === tgt[1]);
                if (!found) continue;
                const fav = found[1];
                if (/expect|Predict/.test(q.clue)) {
                    const nm = q.clue.match(/next \$(\d+)\$/);
                    if (!nm) continue;
                    assert.equal(Number(q.answer), Math.round((fav / total) * (+nm[1])),
                        `${diff}/seed${seed}: expected-count mismatch | "${q.clue.slice(0, 80)}…"`);
                } else {
                    const [en, ed] = simplified(fav, total);
                    const parsed = parseFracAnswer(q.answer);
                    assert.ok(parsed, `unparseable experimental answer "${q.answer}"`);
                    assert.equal(`${parsed[0]}/${parsed[1]}`, `${en}/${ed}`,
                        `${diff}/seed${seed}: rel-freq ${fav}/${total} → ${parsed[0]}/${parsed[1]} (expected ${en}/${ed})`);
                }
                checked++;
            }
        }
    }
    assert.ok(checked > 30, `only ${checked} experimental-probability questions verified`);
});
