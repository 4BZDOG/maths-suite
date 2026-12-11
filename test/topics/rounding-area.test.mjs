// =============================================================
// test/topics/rounding-area.test.mjs — the Hard rounding question is two steps:
// multiply two measured lengths (2 d.p. each), then round the area. The answer, the
// exact product in the working and the deciding-digit note must all agree.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen } from '../_helpers.mjs';

// "5.41" → 541 (hundredths) so that products are exact in integers.
const hundredths = (s) => {
    const [i, f = ''] = s.split('.');
    return Number(i) * 100 + Number((f + '00').slice(0, 2));
};

test('Rounding Hard: rectangle area is the exact product, rounded half up, with a matching note', () => {
    let checked = 0;
    for (let seed = 1; seed <= 200; seed++) {
        const qs = gen({ topic: 'Rounding', difficulty: 'Hard', count: 8, seed,
            subOpsFilter: { Rounding: ['decimal-places'] } });
        for (const q of qs) {
            if (!/rectangle|rectangular/.test(q.clue)) continue;
            const sides = [...q.clue.matchAll(/\$(\d+\.\d+)\$/g)].map((m) => m[1]);
            const dpM = q.clue.match(/(\d) (?:decimal places?|d\.p\.)/);
            assert.ok(sides.length >= 2 && dpM, `could not read the clue: ${q.clue}`);
            const dp = Number(dpM[1]);
            const N = hundredths(sides[0]) * hundredths(sides[1]);   // ten-thousandths
            const drop = 10 ** (4 - dp);
            let rounded = Math.floor(N / drop);
            const deciding = Math.floor(N / (drop / 10)) % 10;
            if (deciding >= 5) rounded += 1;
            const scale = 10 ** dp;
            const want = `${Math.floor(rounded / scale)}.${String(rounded % scale).padStart(dp, '0')}`;
            const label = `seed${seed}: "${q.clue}" → ${q.answer} / ${q.worked}`;
            assert.equal(q.answer, want, `wrong area — ${label}`);
            const note = q.worked.match(/decimal place digit is \$(\d)\$ \((≥ 5, round up|< 5, round down)\)/);
            assert.ok(note, `no deciding-digit note — ${label}`);
            assert.equal(Number(note[1]), deciding, `wrong deciding digit — ${label}`);
            assert.equal(note[2].startsWith('≥'), deciding >= 5, `wrong direction — ${label}`);
            checked++;
        }
    }
    assert.ok(checked > 20, `only ${checked} rectangle areas checked`);
});
