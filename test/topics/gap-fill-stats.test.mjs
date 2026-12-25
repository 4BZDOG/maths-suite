// =============================================================
// test/topics/gap-fill-stats.test.mjs — Easy IQR and Hard range.
//
// Easy IQR: 7 ordered values, Q1/Q3 are whole data values.
// Hard mode/range key: half the questions ask for the range of an
// unsorted set of 9–11 values with negatives and tenths.
// Each answer is recomputed here from the dataset in the clue.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, genStage5, approxEqual, parseDataList } from '../_helpers.mjs';

function median(arr) {
    const s = [...arr].sort((a, b) => a - b);
    const n = s.length, mid = Math.floor(n / 2);
    return n % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}
// Median-excluded halves (the convention used by the IQR branches).
function quartiles(arr) {
    const s = [...arr].sort((a, b) => a - b);
    const n = s.length;
    return [median(s.slice(0, Math.floor(n / 2))), median(s.slice(Math.ceil(n / 2)))];
}

test('Statistics (Easy) IQR: 7 ordered values, Q1/Q3 whole, answer = Q3 − Q1', () => {
    let checked = 0;
    for (let seed = 1; seed <= 300; seed++) {
        const qs = gen({ topic: 'Statistics', difficulty: 'Easy', count: 8, seed,
            subOpsFilter: { Statistics: ['iqr'] } });
        for (const q of qs) {
            if (q.diagram) continue;   // read from a drawing: see spread-pictures.test.mjs
            const data = parseDataList(q.clue);
            const L = `Easy/seed${seed}: "${q.clue}"`;
            assert.ok(data, `${L} — no data list`);
            assert.equal(data.length, 7, `${L} — expected 7 values`);
            assert.deepEqual(data, [...data].sort((a, b) => a - b), `${L} — data not ordered`);
            // 7 values, median excluded from both halves → Q1 = 2nd value, Q3 = 6th value
            const q1 = data[1], q3 = data[5];
            assert.deepEqual(quartiles(data), [q1, q3], `${L} — quartile convention mismatch`);
            assert.ok(approxEqual(Number(q.answer), q3 - q1), `${L} → ${q.answer}, expected ${q3 - q1}`);
            checked++;
        }
    }
    assert.ok(checked > 200, `only ${checked} Easy IQR questions verified`);
});

test('Statistics (Easy) IQR appears in the unfiltered Stage 5 Easy mix', () => {
    let found = 0;
    for (let seed = 1; seed <= 120; seed++) {
        const qs = genStage5({ topic: 'Statistics', difficulty: 'Easy', count: 8, seed });
        found += qs.filter(q => /interquartile|\bIQR\b/i.test(q.clue)).length;
    }
    assert.ok(found > 0, 'Easy IQR never generated in the unfiltered mix');
});

test('Statistics (Hard) mode/range: range questions appear, recompute, use unsorted negatives/decimals', () => {
    let ranges = 0, modes = 0, unsorted = 0, negOrDec = 0;
    for (let seed = 1; seed <= 300; seed++) {
        const qs = gen({ topic: 'Statistics', difficulty: 'Hard', count: 8, seed,
            subOpsFilter: { Statistics: ['mode-range'] } });
        for (const q of qs) {
            const L = `Hard/seed${seed}: "${q.clue}"`;
            // graphs and tables: average-pictures.test.mjs; an x in the list: statistics.test.mjs
            if (q.diagram || /\bx\b/.test(q.clue)) continue;
            if (/\brange\b/i.test(q.clue) && !/\bmode\b/i.test(q.clue)) {
                const data = parseDataList(q.clue);
                assert.ok(data, `${L} — no data list`);
                assert.ok(data.length >= 7 && data.length <= 9, `${L} — expected 7–9 values`);
                const expected = Math.max(...data) - Math.min(...data);
                assert.ok(approxEqual(Number(q.answer), expected), `${L} → ${q.answer}, expected ${expected}`);
                if ([...data].sort((a, b) => a - b).some((v, i) => v !== data[i])) unsorted++;
                if (data.some(v => v < 0 || !Number.isInteger(v))) negOrDec++;
                ranges++;
            } else if (/\bmode\b/i.test(q.clue) && /\brange\b/i.test(q.clue)) {
                // Two-step item: the mode and the range of an unsorted list, answer "m, r".
                const data = parseDataList(q.clue);
                assert.ok(data, `${L} — no data list`);
                const counts = new Map();
                for (const v of data) counts.set(v, (counts.get(v) || 0) + 1);
                const top = Math.max(...counts.values());
                const modeVals = [...counts].filter(([, c]) => c === top).map(([v]) => v);
                assert.equal(modeVals.length, 1, `${L} — the mode must be unique`);
                const [am, ar] = String(q.answer).split(',').map(Number);
                assert.equal(am, modeVals[0], `${L} → mode ${am}, expected ${modeVals[0]}`);
                assert.equal(ar, Math.max(...data) - Math.min(...data), `${L} → range ${ar}`);
                modes++;
            } else if (/\bmode\b/i.test(q.clue)) {
                modes++;
            }
        }
    }
    assert.ok(ranges > 80, `only ${ranges} Hard range questions generated`);
    assert.ok(modes > 80, `only ${modes} Hard mode questions generated`);
    assert.ok(unsorted >= ranges * 0.95, `range sets should be unsorted (${unsorted}/${ranges})`);
    assert.ok(negOrDec > ranges * 0.5, `range sets should include negatives/decimals (${negOrDec}/${ranges})`);
});
